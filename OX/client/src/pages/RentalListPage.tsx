import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { Rental } from '../types';
import { useAuth } from '../context/AuthContext';
import { Search, FileSpreadsheet, Printer, Share2, AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { InvoiceModal } from '../components/InvoiceModal';
import { generateWhatsAppLink, WhatsAppTemplates } from '../services/whatsappService';

export const RentalListPage: React.FC = () => {
  const { activeBranchId } = useAuth();
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  // Selected Rental for Invoice Preview
  const [selectedRental, setSelectedRental] = useState<Rental | null>(null);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);

  const fetchRentals = () => {
    setLoading(true);
    let url = `/rentals?branchId=${activeBranchId}&search=${search}`;
    if (statusFilter) url += `&status=${statusFilter}`;

    api.get(url)
      .then((res) => setRentals(res.data))
      .catch((err) => console.error('Fetch rentals error:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchRentals();
  }, [activeBranchId, search, statusFilter]);

  const handleOpenInvoice = (r: Rental) => {
    setSelectedRental(r);
    setIsInvoiceOpen(true);
  };

  const handleCancelRental = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin membatalkan transaksi sewa ini? Status tabung akan dikembalikan ke FULL.')) return;
    try {
      await api.post(`/rentals/${id}/cancel`);
      fetchRentals();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Gagal membatalkan transaksi.');
    }
  };

  const getStatusBadge = (r: Rental) => {
    if (r.status === 'OVERDUE') {
      return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Overdue</span>;
    }
    if (r.status === 'RETURNED') {
      return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Returned</span>;
    }
    if (r.status === 'CANCELLED') {
      return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-500 flex items-center gap-1"><XCircle className="w-3 h-3" /> Cancelled</span>;
    }
    return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-100 text-sky-700 flex items-center gap-1"><Clock className="w-3 h-3" /> Active</span>;
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Daftar Transaksi Sewa</h1>
        <p className="text-xs text-slate-500">Monitor status sewa aktif, cetak invoice, dan kirim pengingat WhatsApp</p>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari nomor invoice, nama pelanggan, HP..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none"
        >
          <option value="">Semua Status Sewa</option>
          <option value="ACTIVE">Active (Aktif)</option>
          <option value="OVERDUE">Overdue (Terlambat)</option>
          <option value="RETURNED">Returned (Dikembalikan)</option>
          <option value="CANCELLED">Cancelled (Dibatalkan)</option>
        </select>
      </div>

      {/* Rentals Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">Memuat data transaksi sewa...</div>
        ) : rentals.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">Tidak ada data sewa ditemukan.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-4">No. Invoice & Tanggal</th>
                  <th className="p-4">Pelanggan</th>
                  <th className="p-4">Tabung Disewa</th>
                  <th className="p-4">Total & Bayar</th>
                  <th className="p-4">Status Sewa</th>
                  <th className="p-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {rentals.map((r) => {
                  const dueDateStr = new Date(r.dueDate).toLocaleDateString('id-ID');
                  const waText = WhatsAppTemplates.invoice(r.customer.name, r.invoiceNumber, r.totalAmount, dueDateStr);
                  const waLink = generateWhatsAppLink(r.customer.phone, waText);

                  return (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="p-4">
                        <p className="font-mono font-bold text-slate-900 text-sm">#{r.invoiceNumber}</p>
                        <p className="text-[11px] text-slate-400">Jatuh Tempo: {dueDateStr}</p>
                      </td>
                      <td className="p-4">
                        <p className="font-bold text-slate-900">{r.customer.name}</p>
                        <p className="text-[11px] text-slate-500">{r.customer.phone}</p>
                      </td>
                      <td className="p-4">
                        <div className="space-y-1">
                          {r.rentalItems.map((item) => (
                            <span
                              key={item.id}
                              className="inline-block bg-slate-100 text-slate-800 px-2 py-0.5 rounded text-[11px] font-mono mr-1 border border-slate-200"
                            >
                              {item.cylinder.serialNumber} ({item.cylinder.size})
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="p-4">
                        <p className="font-bold text-slate-900">{formatCurrency(r.totalAmount)}</p>
                        <p className={`text-[10px] font-semibold ${r.paymentStatus === 'PAID' ? 'text-emerald-600' : 'text-rose-600'}`}>
                          Lunas: {formatCurrency(r.paidAmount)} ({r.paymentStatus})
                        </p>
                      </td>
                      <td className="p-4">{getStatusBadge(r)}</td>
                      <td className="p-4 text-right space-x-1">
                        <a
                          href={waLink}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 inline-block text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg"
                          title="Kirim Invoice WA"
                        >
                          <Share2 className="w-4 h-4" />
                        </a>
                        <button
                          onClick={() => handleOpenInvoice(r)}
                          className="p-1.5 text-slate-500 hover:text-sky-600 hover:bg-sky-50 rounded-lg"
                          title="Cetak Invoice"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        {r.status === 'ACTIVE' && (
                          <button
                            onClick={() => handleCancelRental(r.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                            title="Batalkan Sewa"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <InvoiceModal
        rental={selectedRental}
        isOpen={isInvoiceOpen}
        onClose={() => setIsInvoiceOpen(false)}
      />
    </div>
  );
};
