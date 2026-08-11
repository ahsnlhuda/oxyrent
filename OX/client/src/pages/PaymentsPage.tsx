import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { Payment } from '../types';
import { useAuth } from '../context/AuthContext';
import { CreditCard, DollarSign, Calendar, Search, PlusCircle, CheckCircle } from 'lucide-react';

export const PaymentsPage: React.FC = () => {
  const { activeBranchId } = useAuth();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get(`/payments?branchId=${activeBranchId}`)
      .then((res) => setPayments(res.data))
      .catch((err) => console.error('Fetch payments error:', err))
      .finally(() => setLoading(false));
  }, [activeBranchId]);

  const totalCash = payments.filter((p) => p.method === 'CASH').reduce((acc, p) => acc + p.amount, 0);
  const totalTransfer = payments.filter((p) => p.method === 'BANK_TRANSFER' || p.method === 'QRIS').reduce((acc, p) => acc + p.amount, 0);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Pembayaran & Rekonsiliasi Kas</h1>
        <p className="text-xs text-slate-500">Pencatatan mutasi kas harian, cicilan piutang, dan penerimaan QRIS / Transfer</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-xs text-slate-500 font-semibold uppercase">Total Penerimaan Tunai (Kas Desk)</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">{formatCurrency(totalCash)}</p>
        </div>
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-xs text-slate-500 font-semibold uppercase">Total QRIS & Bank Transfer</p>
          <p className="text-2xl font-extrabold text-sky-600 mt-1">{formatCurrency(totalTransfer)}</p>
        </div>
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-xs text-slate-500 font-semibold uppercase">Jumlah Transaksi Pembayaran</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{payments.length} Kuitansi</p>
        </div>
      </div>

      {/* Payments History Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">Memuat mutasi pembayaran...</div>
        ) : payments.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">Belum ada riwayat pembayaran.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-4">Tanggal & No Kuitansi</th>
                  <th className="p-4">Keterangan / Pelanggan</th>
                  <th className="p-4">Metode Bayar</th>
                  <th className="p-4 text-right">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="p-4">
                      <p className="font-mono font-bold text-slate-900">{p.referenceNumber || `PY-${p.id.substring(0, 8)}`}</p>
                      <p className="text-[11px] text-slate-400">{new Date(p.paymentDate).toLocaleString('id-ID')}</p>
                    </td>
                    <td className="p-4">
                      <p className="font-semibold text-slate-800">{p.notes || 'Pembayaran Transaksi'}</p>
                      {p.rental && <p className="text-[11px] text-slate-500">Invoice: #{p.rental.invoiceNumber} ({p.rental.customer.name})</p>}
                    </td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800">
                        {p.method}
                      </span>
                    </td>
                    <td className={`p-4 text-right font-mono font-bold text-sm ${p.amount < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {formatCurrency(p.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
