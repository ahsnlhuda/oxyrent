import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { Cylinder, RefillTransaction, PriceList } from '../types';
import { useAuth } from '../context/AuthContext';
import { RefreshCw, QrCode, Search, CheckCircle, Gauge, UserCheck } from 'lucide-react';
import { QRScannerModal } from '../components/QRScannerModal';

export const RefillsPage: React.FC = () => {
  const { activeBranchId, user } = useAuth();
  const [cylinders, setCylinders] = useState<Cylinder[]>([]);
  const [priceLists, setPriceLists] = useState<PriceList[]>([]);
  const [refills, setRefills] = useState<RefillTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [selectedCylinderId, setSelectedCylinderId] = useState('');
  const [pressureBefore, setPressureBefore] = useState<number>(10);
  const [pressureAfter, setPressureAfter] = useState<number>(150);
  const [refillPrice, setRefillPrice] = useState<number>(45000);
  const [operatorName, setOperatorName] = useState(user?.name || 'Operator Filling');
  const [notes, setNotes] = useState('');

  const [isQrModalOpen, setIsQrModalOpen] = useState(false);

  const fetchRefillHistory = () => {
    setLoading(true);
    api.get(`/refills?branchId=${activeBranchId}`)
      .then((res) => setRefills(res.data))
      .catch((err) => console.error('Fetch refills error:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    api.get(`/cylinders?branchId=${activeBranchId}`).then((res) => setCylinders(res.data));
    api.get(`/price-lists?branchId=${activeBranchId}`).then((res) => setPriceLists(res.data));
    fetchRefillHistory();
  }, [activeBranchId]);

  // When cylinder changes, update price
  useEffect(() => {
    if (selectedCylinderId) {
      const cyl = cylinders.find((c) => c.id === selectedCylinderId);
      if (cyl) {
        const pl = priceLists.find((p) => p.cylinderSize === cyl.size);
        if (pl) setRefillPrice(pl.refillPrice);
      }
    }
  }, [selectedCylinderId, cylinders, priceLists]);

  const handleSubmitRefill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCylinderId) {
      alert('Pilih tabung oksigen yang akan diisi ulang.');
      return;
    }

    try {
      const payload = {
        cylinderId: selectedCylinderId,
        pressureBefore,
        pressureAfter,
        refillPrice,
        operatorName,
        notes,
      };

      await api.post('/refills', payload);
      alert('Isi ulang oksigen berhasil dicatat! Status tabung kini FULL.');

      // Reset
      setSelectedCylinderId('');
      setNotes('');
      fetchRefillHistory();
      // Refresh cylinders list
      api.get(`/cylinders?branchId=${activeBranchId}`).then((res) => setCylinders(res.data));
    } catch (err: any) {
      alert(err.response?.data?.error || 'Gagal mencatat isi ulang.');
    }
  };

  const handleScanSerial = (serial: string) => {
    const found = cylinders.find((c) => c.serialNumber === serial || c.qrCode === serial);
    if (found) {
      setSelectedCylinderId(found.id);
    } else {
      alert(`Tabung dengan seri ${serial} tidak ditemukan.`);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Pengisian Ulang Oksigen Medis</h1>
        <p className="text-xs text-slate-500">Pencatatan volume pressure bar/psi sebelum & sesudah pengisian tabung</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Refill Form */}
        <div className="lg:col-span-1 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-emerald-600" />
              <span>Form Pengisian Oksigen</span>
            </h3>
            <button
              type="button"
              onClick={() => setIsQrModalOpen(true)}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
              title="Scan QR Code"
            >
              <QrCode className="w-4 h-4 text-emerald-600" />
            </button>
          </div>

          <form onSubmit={handleSubmitRefill} className="space-y-4 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Pilih Tabung Oksigen *</label>
              <select
                required
                value={selectedCylinderId}
                onChange={(e) => setSelectedCylinderId(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-sky-500"
              >
                <option value="">-- Pilih Tabung (Internal/Pelanggan) --</option>
                {cylinders.map((cyl) => (
                  <option key={cyl.id} value={cyl.id}>
                    {cyl.serialNumber} • Tabung {cyl.size} ({cyl.status})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Tekanan Awal (Bar)</label>
                <input
                  type="number"
                  value={pressureBefore}
                  onChange={(e) => setPressureBefore(Number(e.target.value))}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Tekanan Akhir (Bar)</label>
                <input
                  type="number"
                  value={pressureAfter}
                  onChange={(e) => setPressureAfter(Number(e.target.value))}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-emerald-600"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Tarif Isi Ulang</label>
              <input
                type="number"
                value={refillPrice}
                onChange={(e) => setRefillPrice(Number(e.target.value))}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-sky-700"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Operator Pengisian *</label>
              <input
                type="text"
                required
                value={operatorName}
                onChange={(e) => setOperatorName(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Catatan Tambahan</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Pengisian gas medis 99.5% pure"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-extrabold text-xs shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-1.5"
            >
              <CheckCircle className="w-4 h-4" /> Simpan & Ubah Status FULL
            </button>
          </form>
        </div>

        {/* Refill History Table */}
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="font-bold text-slate-800 text-sm">Riwayat Isi Ulang Oksigen</h3>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">Memuat riwayat...</div>
          ) : refills.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">Belum ada transaksi isi ulang.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-3">Waktu & Tabung</th>
                    <th className="p-3">Tekanan Gas (Bar)</th>
                    <th className="p-3">Harga Isi Ulang</th>
                    <th className="p-3">Operator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {refills.map((rf) => (
                    <tr key={rf.id} className="hover:bg-slate-50">
                      <td className="p-3">
                        <p className="font-mono font-bold text-slate-900">{rf.cylinder.serialNumber}</p>
                        <p className="text-[10px] text-slate-400">
                          {new Date(rf.refillDate).toLocaleString('id-ID')}
                        </p>
                      </td>
                      <td className="p-3">
                        <span className="font-mono font-semibold text-emerald-600">
                          {rf.pressureBefore} Bar ➔ {rf.pressureAfter} Bar
                        </span>
                      </td>
                      <td className="p-3 font-bold text-slate-800">
                        {formatCurrency(rf.refillPrice)}
                      </td>
                      <td className="p-3 text-slate-700">{rf.operatorName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <QRScannerModal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        onSelectCylinderSerial={handleScanSerial}
      />
    </div>
  );
};
