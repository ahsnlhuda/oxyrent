import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { exportToExcel, exportTableToPDF } from '../services/exportService';
import { BarChart4, FileSpreadsheet, Download, Calendar, DollarSign, Cylinder, RefreshCw, Filter } from 'lucide-react';

export const ReportsPage: React.FC = () => {
  const { activeBranchId } = useAuth();
  const [activeTab, setActiveTab] = useState<'sewa' | 'refill' | 'stok' | 'keuangan'>('sewa');
  const [startDate, setStartDate] = useState('2026-08-01');
  const [endDate, setEndDate] = useState('2026-08-31');
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState<any>(null);

  const fetchReport = () => {
    setLoading(true);
    let endpoint = '/reports/rentals';
    if (activeTab === 'refill') endpoint = '/reports/refills';
    else if (activeTab === 'stok') endpoint = '/reports/stock';
    else if (activeTab === 'keuangan') endpoint = '/reports/financial';

    api.get(`${endpoint}?branchId=${activeBranchId}&startDate=${startDate}&endDate=${endDate}`)
      .then((res) => setReportData(res.data))
      .catch((err) => console.error('Fetch report error:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchReport();
  }, [activeBranchId, activeTab, startDate, endDate]);

  const handleExportPDF = () => {
    if (!reportData) return;
    if (activeTab === 'sewa') {
      const headers = ['No Invoice', 'Pelanggan', 'Tgl Sewa', 'Total Amount', 'Status'];
      const rows = (reportData.rentals || []).map((r: any) => [
        r.invoiceNumber,
        r.customer.name,
        new Date(r.startDate).toLocaleDateString('id-ID'),
        `Rp ${r.totalAmount.toLocaleString('id-ID')}`,
        r.status,
      ]);
      exportTableToPDF('Laporan Transaksi Sewa Tabung', headers, rows, 'Laporan_Sewa_OxyRent');
    } else if (activeTab === 'refill') {
      const headers = ['Tgl Refill', 'Tabung Seri', 'Tekanan (Bar)', 'Harga', 'Operator'];
      const rows = (reportData.refills || []).map((rf: any) => [
        new Date(rf.refillDate).toLocaleDateString('id-ID'),
        rf.cylinder.serialNumber,
        `${rf.pressureBefore} -> ${rf.pressureAfter}`,
        `Rp ${rf.refillPrice.toLocaleString('id-ID')}`,
        rf.operatorName,
      ]);
      exportTableToPDF('Laporan Isi Ulang Oksigen', headers, rows, 'Laporan_IsiUlang_OxyRent');
    } else if (activeTab === 'keuangan') {
      const headers = ['Tgl Bayar', 'No Kuitansi', 'Keterangan', 'Metode', 'Jumlah'];
      const rows = (reportData.payments || []).map((p: any) => [
        new Date(p.paymentDate).toLocaleDateString('id-ID'),
        p.referenceNumber || '-',
        p.notes || 'Pembayaran',
        p.method,
        `Rp ${p.amount.toLocaleString('id-ID')}`,
      ]);
      exportTableToPDF('Laporan Keuangan & Kas', headers, rows, 'Laporan_Keuangan_OxyRent');
    }
  };

  const handleExportExcel = () => {
    if (!reportData) return;
    if (activeTab === 'sewa') {
      const excelData = (reportData.rentals || []).map((r: any) => ({
        Invoice: r.invoiceNumber,
        Pelanggan: r.customer.name,
        Tanggal_Sewa: new Date(r.startDate).toLocaleDateString('id-ID'),
        Jatuh_Tempo: new Date(r.dueDate).toLocaleDateString('id-ID'),
        Subtotal: r.subtotal,
        Deposit: r.depositAmount,
        Total: r.totalAmount,
        Paid: r.paidAmount,
        Status: r.status,
      }));
      exportToExcel(excelData, 'Laporan_Sewa');
    } else if (activeTab === 'refill') {
      const excelData = (reportData.refills || []).map((rf: any) => ({
        Tanggal: new Date(rf.refillDate).toLocaleDateString('id-ID'),
        Seri_Tabung: rf.cylinder.serialNumber,
        Ukuran: rf.cylinder.size,
        Tekanan_Awal: rf.pressureBefore,
        Tekanan_Akhir: rf.pressureAfter,
        Harga: rf.refillPrice,
        Operator: rf.operatorName,
      }));
      exportToExcel(excelData, 'Laporan_IsiUlang');
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Laporan & Analisis Bisnis</h1>
          <p className="text-xs text-slate-500">Ekspor laporan sewa, isi ulang, stok, dan laporan keuangan ke PDF/Excel</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-1.5 px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs"
          >
            <Download className="w-3.5 h-3.5" /> Export PDF
          </button>
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Export Excel
          </button>
        </div>
      </div>

      {/* Tabs & Date Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between gap-4">
        <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold">
          <button
            onClick={() => setActiveTab('sewa')}
            className={`px-4 py-2 rounded-lg transition-all ${activeTab === 'sewa' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
          >
            Laporan Sewa
          </button>
          <button
            onClick={() => setActiveTab('refill')}
            className={`px-4 py-2 rounded-lg transition-all ${activeTab === 'refill' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
          >
            Laporan Isi Ulang
          </button>
          <button
            onClick={() => setActiveTab('stok')}
            className={`px-4 py-2 rounded-lg transition-all ${activeTab === 'stok' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
          >
            Laporan Stok
          </button>
          <button
            onClick={() => setActiveTab('keuangan')}
            className={`px-4 py-2 rounded-lg transition-all ${activeTab === 'keuangan' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
          >
            Laporan Keuangan
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Calendar className="w-4 h-4 text-slate-400" />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="p-1.5 border border-slate-200 rounded-lg"
          />
          <span className="text-slate-400">s/d</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="p-1.5 border border-slate-200 rounded-lg"
          />
        </div>
      </div>

      {/* Report Content */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">Menyusun laporan...</div>
        ) : !reportData ? (
          <div className="py-12 text-center text-xs text-slate-400">Pilih periode laporan.</div>
        ) : (
          <div className="space-y-6">
            {/* Sewa Tab */}
            {activeTab === 'sewa' && (
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-slate-800 text-sm">Ringkasan Laporan Sewa Tabung</h3>
                  <div className="text-xs font-bold text-sky-700 bg-sky-50 px-3 py-1.5 rounded-lg border border-sky-100">
                    Total Transaksi: {reportData.summary?.totalVolume} • Total Omzet: {formatCurrency(reportData.summary?.totalRevenue || 0)}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                      <tr>
                        <th className="p-3">Invoice</th>
                        <th className="p-3">Pelanggan</th>
                        <th className="p-3">Tanggal Sewa</th>
                        <th className="p-3 text-right">Subtotal</th>
                        <th className="p-3 text-right">Deposit</th>
                        <th className="p-3 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {(reportData.rentals || []).map((r: any) => (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="p-3 font-mono font-bold text-slate-800">#{r.invoiceNumber}</td>
                          <td className="p-3">{r.customer.name}</td>
                          <td className="p-3">{new Date(r.startDate).toLocaleDateString('id-ID')}</td>
                          <td className="p-3 text-right">{formatCurrency(r.subtotal)}</td>
                          <td className="p-3 text-right text-amber-600">{formatCurrency(r.depositAmount)}</td>
                          <td className="p-3 text-right font-bold text-slate-900">{formatCurrency(r.totalAmount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Refill Tab */}
            {activeTab === 'refill' && (
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-slate-800 text-sm">Ringkasan Laporan Isi Ulang Oksigen</h3>
                  <div className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100">
                    Total Tabung Terisi: {reportData.summary?.totalVolume} • Revenue: {formatCurrency(reportData.summary?.totalRevenue || 0)}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                      <tr>
                        <th className="p-3">Tgl Refill</th>
                        <th className="p-3">Seri Tabung</th>
                        <th className="p-3">Ukuran</th>
                        <th className="p-3">Tekanan Awal/Akhir</th>
                        <th className="p-3">Operator</th>
                        <th className="p-3 text-right">Harga</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {(reportData.refills || []).map((rf: any) => (
                        <tr key={rf.id} className="hover:bg-slate-50">
                          <td className="p-3">{new Date(rf.refillDate).toLocaleDateString('id-ID')}</td>
                          <td className="p-3 font-mono font-bold text-slate-800">{rf.cylinder.serialNumber}</td>
                          <td className="p-3">{rf.cylinder.size}</td>
                          <td className="p-3 font-mono text-emerald-600">{rf.pressureBefore} Bar ➔ {rf.pressureAfter} Bar</td>
                          <td className="p-3">{rf.operatorName}</td>
                          <td className="p-3 text-right font-bold">{formatCurrency(rf.refillPrice)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Stok Tab */}
            {activeTab === 'stok' && (
              <div className="space-y-4">
                <h3 className="font-bold text-slate-800 text-sm">Ringkasan Status Tabung Gudang</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-center">
                    <p className="text-xs text-emerald-600 font-semibold">Tabung FULL (Siap)</p>
                    <p className="text-2xl font-black text-emerald-800 mt-1">{reportData.summary?.fullCount}</p>
                  </div>
                  <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl text-center">
                    <p className="text-xs text-amber-600 font-semibold">Tabung EMPTY (Kosong)</p>
                    <p className="text-2xl font-black text-amber-800 mt-1">{reportData.summary?.emptyCount}</p>
                  </div>
                  <div className="p-4 bg-sky-50 border border-sky-100 rounded-2xl text-center">
                    <p className="text-xs text-sky-600 font-semibold">Tabung RENTED (Disewa)</p>
                    <p className="text-2xl font-black text-sky-800 mt-1">{reportData.summary?.rentedCount}</p>
                  </div>
                  <div className="p-4 bg-purple-50 border border-purple-100 rounded-2xl text-center">
                    <p className="text-xs text-purple-600 font-semibold">Tabung SERVICE (Servis)</p>
                    <p className="text-2xl font-black text-purple-800 mt-1">{reportData.summary?.serviceCount}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Financial Tab */}
            {activeTab === 'keuangan' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl">
                    <p className="text-xs text-emerald-600 font-semibold uppercase">Total Arus Kas Masuk</p>
                    <p className="text-xl font-extrabold text-emerald-800 mt-1">{formatCurrency(reportData.summary?.totalInflow || 0)}</p>
                  </div>
                  <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl">
                    <p className="text-xs text-rose-600 font-semibold uppercase">Total Pengembalian Deposit</p>
                    <p className="text-xl font-extrabold text-rose-800 mt-1">{formatCurrency(reportData.summary?.totalOutflow || 0)}</p>
                  </div>
                  <div className="p-4 bg-sky-50 border border-sky-100 rounded-2xl">
                    <p className="text-xs text-sky-600 font-semibold uppercase">Piutang Belum Tertagih</p>
                    <p className="text-xl font-extrabold text-sky-800 mt-1">{formatCurrency(reportData.summary?.totalPiutang || 0)}</p>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-800 text-xs mb-3">Rincian Penerimaan Kuitansi Kas</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                        <tr>
                          <th className="p-3">Tanggal</th>
                          <th className="p-3">No Ref</th>
                          <th className="p-3">Keterangan</th>
                          <th className="p-3">Metode</th>
                          <th className="p-3 text-right">Jumlah</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium">
                        {(reportData.payments || []).map((p: any) => (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="p-3">{new Date(p.paymentDate).toLocaleDateString('id-ID')}</td>
                            <td className="p-3 font-mono font-bold text-slate-800">{p.referenceNumber || '-'}</td>
                            <td className="p-3">{p.notes}</td>
                            <td className="p-3">{p.method}</td>
                            <td className={`p-3 text-right font-bold ${p.amount < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                              {formatCurrency(p.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
