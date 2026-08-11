import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatCard } from '../components/StatCard';
import {
  Cylinder,
  CheckCircle,
  Clock,
  AlertTriangle,
  RefreshCw,
  DollarSign,
  TrendingUp,
  Percent,
  Calendar,
  AlertCircle,
  Share2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import { generateWhatsAppLink, WhatsAppTemplates } from '../services/whatsappService';

export const DashboardPage: React.FC = () => {
  const { activeBranchId, user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    setLoading(true);
    api.get(`/dashboard/summary?branchId=${activeBranchId}`)
      .then((res) => setData(res.data))
      .catch((err) => console.error('Dashboard load error:', err))
      .finally(() => setLoading(false));
  }, [activeBranchId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin w-8 h-8 border-4 border-sky-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  const summary = data?.summary || {};
  const charts = data?.charts || {};
  const alerts = data?.alerts || {};

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount);
  };

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 rounded-3xl p-6 lg:p-8 text-white shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-xs font-semibold px-3 py-1 bg-sky-500/20 text-sky-300 border border-sky-500/30 rounded-full">
            Outlet: {user?.branchName || 'Cabang Utama'}
          </span>
          <h1 className="text-2xl lg:text-3xl font-black tracking-tight mt-2">
            Selamat Datang, {user?.name}! 👋
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Ringkasan operasional sewa, stok tabung penuh, isi ulang oksigen medis, dan analisis omzet harian.
          </p>
        </div>
        <div className="bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/10 flex items-center gap-4">
          <div>
            <p className="text-[10px] text-slate-300 uppercase font-semibold">Tingkat Utilisasi Tabung</p>
            <p className="text-2xl font-extrabold text-emerald-400">{summary.utilizationRate}%</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
            <Percent className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Tabung Tersedia (Penuh)"
          value={summary.availableCylinders}
          subtitle={`Dari total ${summary.totalCylinders} tabung`}
          icon={CheckCircle}
          color="emerald"
        />
        <StatCard
          title="Tabung Disewa"
          value={summary.rentedCylinders}
          subtitle={`${summary.utilizationRate}% terpakai`}
          icon={Cylinder}
          color="blue"
        />
        <StatCard
          title="Jatuh Tempo Hari Ini"
          value={summary.dueTodayCount}
          subtitle="Perlu perhatian & konfirmasi"
          icon={Clock}
          color="amber"
        />
        <StatCard
          title="Tabung Terlambat"
          value={summary.overdueCount}
          subtitle="Melewati tanggal kembali"
          icon={AlertTriangle}
          color="rose"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Isi Ulang Hari Ini"
          value={`${summary.refillsTodayCount} Tabung`}
          subtitle="Oksigen medis & industri"
          icon={RefreshCw}
          color="purple"
        />
        <StatCard
          title="Pendapatan Hari Ini"
          value={formatCurrency(summary.revenueToday)}
          subtitle="Kas diterima hari ini"
          icon={DollarSign}
          color="indigo"
        />
        <StatCard
          title="Pendapatan Bulan Berjalan"
          value={formatCurrency(summary.revenueMonth)}
          subtitle="Omzet bulan ini"
          icon={TrendingUp}
          color="emerald"
        />
      </div>

      {/* Hydrotest Alert Banner if present */}
      {alerts.hydrotestWarnings && alerts.hydrotestWarnings.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-xs font-bold text-amber-800">
              Peringatan Hydrotest Tabung (Jatuh Tempo &lt; 30 Hari)
            </h4>
            <p className="text-xs text-amber-700 mt-0.5">
              Terdapat {alerts.hydrotestWarnings.length} tabung yang memerlukan ujipetik hydrotest berkala untuk menjamin keamanan medis.
            </p>
            <div className="flex flex-wrap gap-2 mt-2">
              {alerts.hydrotestWarnings.map((item: any) => (
                <span key={item.id} className="text-[11px] font-mono font-semibold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md border border-amber-300">
                  {item.serialNumber} ({item.size}) - {new Date(item.hydrotestDate).toLocaleDateString('id-ID')}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Visual Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 30 Days Revenue Area Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Grafik Pendapatan 30 Hari Terakhir</h3>
              <p className="text-xs text-slate-500">Tren arus kas penerimaan transaksi sewa & isi ulang</p>
            </div>
            <span className="p-2 bg-sky-50 text-sky-600 rounded-xl">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.revenueChart || []}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} />
                <YAxis stroke="#94a3b8" fontSize={10} tickFormatter={(v) => `${v / 1000}k`} />
                <Tooltip
                  formatter={(val: number) => [formatCurrency(val), 'Pendapatan']}
                  labelFormatter={(label) => `Tanggal: ${label}`}
                />
                <Area type="monotone" dataKey="revenue" stroke="#0284c7" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Refills Daily Volume Bar Chart */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Jumlah Isi Ulang (7 Hari)</h3>
              <p className="text-xs text-slate-500">Volume tabung terisi per hari</p>
            </div>
            <span className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <RefreshCw className="w-4 h-4" />
            </span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.refillChart || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} />
                <YAxis stroke="#94a3b8" fontSize={10} allowDecimals={false} />
                <Tooltip formatter={(val: number) => [`${val} Tabung`, 'Terisi']} />
                <Bar dataKey="count" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Overdue Rentals Warning Table */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>Sewa Terlambat Yang Membutuhkan Tindakan</span>
            </h3>
            <p className="text-xs text-slate-500">Kirim reminder WhatsApp otomatis untuk mempercepat pengembalian</p>
          </div>
        </div>

        {alerts.overdueRentals && alerts.overdueRentals.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="p-3">No Invoice</th>
                  <th className="p-3">Pelanggan</th>
                  <th className="p-3">Tabung</th>
                  <th className="p-3">Tanggal Jatuh Tempo</th>
                  <th className="p-3 text-right">Aksi Reminder</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {alerts.overdueRentals.map((rental: any) => {
                  const dueDateStr = new Date(rental.dueDate).toLocaleDateString('id-ID');
                  const waText = WhatsAppTemplates.overdue(rental.customer.name, rental.invoiceNumber, dueDateStr, 3);
                  const waLink = generateWhatsAppLink(rental.customer.phone, waText);

                  return (
                    <tr key={rental.id} className="hover:bg-slate-50">
                      <td className="p-3 font-mono font-bold text-slate-800">#{rental.invoiceNumber}</td>
                      <td className="p-3">
                        <p className="font-semibold text-slate-900">{rental.customer.name}</p>
                        <p className="text-[11px] text-slate-500">{rental.customer.phone}</p>
                      </td>
                      <td className="p-3">
                        {rental.rentalItems.map((item: any) => (
                          <span key={item.id} className="inline-block bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-mono mr-1">
                            {item.cylinder.serialNumber}
                          </span>
                        ))}
                      </td>
                      <td className="p-3 text-rose-600 font-bold">{dueDateStr}</td>
                      <td className="p-3 text-right">
                        <a
                          href={waLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold"
                        >
                          <Share2 className="w-3.5 h-3.5" /> Kirim WA Denda
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-8 text-center text-slate-400 text-xs">
            Tidak ada transaksi sewa yang terlambat saat ini. 👍
          </div>
        )}
      </div>
    </div>
  );
};
