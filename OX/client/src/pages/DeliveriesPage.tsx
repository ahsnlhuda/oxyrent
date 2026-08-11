import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { DeliveryOrder, User } from '../types';
import { useAuth } from '../context/AuthContext';
import { Truck, MapPin, Navigation, PenTool, CheckCircle, Clock, UserCheck, Image, Camera } from 'lucide-react';
import { SignaturePadModal } from '../components/SignaturePadModal';

export const DeliveriesPage: React.FC = () => {
  const { user } = useAuth();
  const [deliveries, setDeliveries] = useState<DeliveryOrder[]>([]);
  const [couriers, setCouriers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Signature Modal State
  const [selectedDeliveryId, setSelectedDeliveryId] = useState<string | null>(null);
  const [isSigModalOpen, setIsSigModalOpen] = useState(false);

  const fetchDeliveries = () => {
    setLoading(true);
    api.get('/deliveries')
      .then((res) => setDeliveries(res.data))
      .catch((err) => console.error('Fetch deliveries error:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDeliveries();
    api.get('/users').then((res) => {
      setCouriers(res.data.filter((u: User) => u.role === 'KURIR'));
    });
  }, []);

  const handleAssignCourier = async (deliveryId: string, courierId: string) => {
    try {
      await api.put(`/deliveries/${deliveryId}/assign`, { courierId });
      fetchDeliveries();
    } catch (err: any) {
      alert('Gagal menugaskan kurir.');
    }
  };

  const handleUpdateStatus = async (deliveryId: string, status: string, extra = {}) => {
    try {
      await api.put(`/deliveries/${deliveryId}/status`, { status, ...extra });
      fetchDeliveries();
    } catch (err: any) {
      alert('Gagal memperbarui status pengiriman.');
    }
  };

  const handleSaveSignature = (base64Signature: string) => {
    if (selectedDeliveryId) {
      handleUpdateStatus(selectedDeliveryId, 'COMPLETED', { signatureImage: base64Signature });
    }
  };

  const isCourierView = user?.role === 'KURIR';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            {isCourierView ? '📱 Modul Mobile Kurir' : 'Manajemen Pengiriman & Antar Jemput'}
          </h1>
          <p className="text-xs text-slate-500">Jadwal kurir, rute Google Maps, bukti foto, dan tanda tangan digital pelanggan</p>
        </div>
      </div>

      {/* Deliveries List */}
      {loading ? (
        <div className="py-12 text-center text-xs text-slate-400">Memuat jadwal pengiriman...</div>
      ) : deliveries.length === 0 ? (
        <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center text-xs text-slate-400">
          Belum ada jadwal pengantaran atau penjemputan tabung.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {deliveries.map((del) => {
            const isCompleted = del.status === 'COMPLETED';
            const isOnTheWay = del.status === 'ON_THE_WAY';

            // Google Maps link
            const mapsUrl = del.latitude && del.longitude
              ? `https://www.google.com/maps/search/?api=1&query=${del.latitude},${del.longitude}`
              : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(del.address)}`;

            return (
              <div
                key={del.id}
                className={`bg-white rounded-3xl p-5 border shadow-xs transition-all space-y-4 flex flex-col justify-between ${
                  isOnTheWay ? 'border-sky-500 ring-2 ring-sky-500/20' : 'border-slate-200'
                }`}
              >
                <div>
                  {/* Status & Type Header */}
                  <div className="flex justify-between items-center mb-3">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      del.orderType === 'DELIVERY' ? 'bg-sky-100 text-sky-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {del.orderType === 'DELIVERY' ? '🚚 Antar Tabung' : '🔄 Jemput Tabung'}
                    </span>

                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      isCompleted
                        ? 'bg-emerald-100 text-emerald-700'
                        : isOnTheWay
                        ? 'bg-sky-100 text-sky-700 animate-pulse'
                        : 'bg-slate-100 text-slate-700'
                    }`}>
                      {del.status}
                    </span>
                  </div>

                  {/* Customer & Address info */}
                  {del.rental && (
                    <div className="space-y-1">
                      <p className="font-extrabold text-slate-900 text-sm">{del.rental.customer.name}</p>
                      <p className="text-xs text-slate-500">HP: {del.rental.customer.phone}</p>
                    </div>
                  )}

                  <div className="mt-3 p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-start gap-2 text-xs text-slate-600">
                    <MapPin className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                    <span>{del.address}</span>
                  </div>

                  {/* Assigned Courier */}
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                    <span className="text-[11px]">Kurir Bertugas:</span>
                    {del.courier ? (
                      <span className="font-bold text-slate-800">{del.courier.name}</span>
                    ) : (
                      <select
                        onChange={(e) => handleAssignCourier(del.id, e.target.value)}
                        className="p-1 border border-slate-200 rounded text-xs text-slate-700"
                      >
                        <option value="">-- Assign Kurir --</option>
                        {couriers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                {/* Courier Actions Footer */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  {/* Google Maps Nav */}
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5"
                  >
                    <Navigation className="w-3.5 h-3.5 text-sky-600" /> Buka Google Maps
                  </a>

                  {!isCompleted && (
                    <div className="flex gap-2">
                      {!isOnTheWay ? (
                        <button
                          onClick={() => handleUpdateStatus(del.id, 'ON_THE_WAY')}
                          className="flex-1 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl font-bold text-xs"
                        >
                          ▶ Mulai Perjalanan
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            setSelectedDeliveryId(del.id);
                            setIsSigModalOpen(true);
                          }}
                          className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5"
                        >
                          <PenTool className="w-3.5 h-3.5" /> Tanda Tangan & Selesai
                        </button>
                      )}
                    </div>
                  )}

                  {isCompleted && del.signatureImage && (
                    <div className="p-2 bg-emerald-50 border border-emerald-100 rounded-xl text-center">
                      <p className="text-[10px] font-bold text-emerald-800 mb-1">Bukti Tanda Tangan Pelanggan:</p>
                      <img src={del.signatureImage} alt="Signature" className="h-10 mx-auto object-contain" />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Signature Modal */}
      <SignaturePadModal
        isOpen={isSigModalOpen}
        onClose={() => setIsSigModalOpen(false)}
        onSaveSignature={handleSaveSignature}
      />
    </div>
  );
};
