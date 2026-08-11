import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Bell, AlertTriangle, Cylinder, Share2, Clock, CheckCircle } from 'lucide-react';
import { generateWhatsAppLink, WhatsAppTemplates } from '../services/whatsappService';

export const RemindersPage: React.FC = () => {
  const { activeBranchId } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get(`/dashboard/summary?branchId=${activeBranchId}`)
      .then((res) => setData(res.data))
      .catch((err) => console.error('Reminder load error:', err))
      .finally(() => setLoading(false));
  }, [activeBranchId]);

  const overdueRentals = data?.alerts?.overdueRentals || [];
  const hydrotestWarnings = data?.alerts?.hydrotestWarnings || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Pusat Pengingat & Reminder System</h1>
        <p className="text-xs text-slate-500">Notifikasi otomatis jatuh tempo sewa, pengujian hydrotest berkala, dan jadwal perawatan</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Overdue Rentals Card */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>Sewa Jatuh Tempo / Terlambat ({overdueRentals.length})</span>
            </h3>
          </div>

          {overdueRentals.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">Tidak ada penyewa yang terlambat saat ini.</div>
          ) : (
            <div className="space-y-3">
              {overdueRentals.map((r: any) => {
                const dueDateStr = new Date(r.dueDate).toLocaleDateString('id-ID');
                const waText = WhatsAppTemplates.overdue(r.customer.name, r.invoiceNumber, dueDateStr, 2);
                const waLink = generateWhatsAppLink(r.customer.phone, waText);

                return (
                  <div key={r.id} className="p-3 bg-rose-50/50 border border-rose-100 rounded-2xl flex justify-between items-center text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{r.customer.name}</p>
                      <p className="text-[11px] text-rose-600 font-semibold">Invoice #{r.invoiceNumber} • Due: {dueDateStr}</p>
                    </div>
                    <a
                      href={waLink}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg font-semibold flex items-center gap-1 text-[11px]"
                    >
                      <Share2 className="w-3 h-3" /> WA Alert
                    </a>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Hydrotest Warnings Card */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Cylinder className="w-4 h-4 text-amber-600" />
              <span>Jadwal Hydrotest Tabung H-30 ({hydrotestWarnings.length})</span>
            </h3>
          </div>

          {hydrotestWarnings.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">Semua tabung telah lulus hydrotest aktif.</div>
          ) : (
            <div className="space-y-3">
              {hydrotestWarnings.map((cyl: any) => (
                <div key={cyl.id} className="p-3 bg-amber-50/50 border border-amber-100 rounded-2xl flex justify-between items-center text-xs">
                  <div>
                    <p className="font-mono font-bold text-slate-900">{cyl.serialNumber}</p>
                    <p className="text-[11px] text-amber-700">Tipe: {cyl.type} ({cyl.size})</p>
                  </div>
                  <span className="text-[11px] font-bold text-amber-900 bg-amber-200/60 px-2.5 py-1 rounded-md">
                    Uji: {new Date(cyl.hydrotestDate).toLocaleDateString('id-ID')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
