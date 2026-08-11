import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { PriceList, CylinderSize } from '../types';
import { useAuth } from '../context/AuthContext';
import { Tags, Save, CheckCircle } from 'lucide-react';

export const PriceListPage: React.FC = () => {
  const { activeBranchId } = useAuth();
  const [priceLists, setPriceLists] = useState<PriceList[]>([]);
  const [loading, setLoading] = useState(true);

  const sizes: CylinderSize[] = ['1m3', '1.5m3', '2m3', '6m3'];

  const fetchPriceLists = () => {
    setLoading(true);
    api.get(`/price-lists?branchId=${activeBranchId}`)
      .then((res) => setPriceLists(res.data))
      .catch((err) => console.error('Fetch prices error:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchPriceLists();
  }, [activeBranchId]);

  const handleSavePrice = async (size: CylinderSize, data: any) => {
    try {
      await api.post('/price-lists', {
        cylinderSize: size,
        ...data,
        branchId: activeBranchId,
      });
      alert(`Tarif untuk ukuran ${size} berhasil diperbarui.`);
      fetchPriceLists();
    } catch (err: any) {
      alert('Gagal menyimpan tarif.');
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Daftar Harga & Deposit Tabung</h1>
        <p className="text-xs text-slate-500">Pengaturan tarif sewa harian/mingguan/bulanan, deposit jaminan, & biaya isi ulang</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {sizes.map((size) => {
          const current = priceLists.find((p) => p.cylinderSize === size) || {
            rentalDaily: 30000,
            rentalWeekly: 180000,
            rentalMonthly: 600000,
            refillPrice: 45000,
            depositAmount: 500000,
            deliveryFee: 25000,
            pickupFee: 25000,
          };

          return (
            <PriceCard
              key={size}
              size={size}
              initialData={current}
              onSave={(data) => handleSavePrice(size, data)}
            />
          );
        })}
      </div>
    </div>
  );
};

const PriceCard: React.FC<{ size: CylinderSize; initialData: any; onSave: (data: any) => void }> = ({ size, initialData, onSave }) => {
  const [formData, setFormData] = useState(initialData);

  useEffect(() => {
    setFormData(initialData);
  }, [initialData]);

  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
            <Tags className="w-4 h-4" />
          </div>
          <h3 className="font-extrabold text-slate-900 text-sm">Ukuran Tabung {size}</h3>
        </div>
        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">Medis & Industri</span>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <div>
          <label className="font-semibold text-slate-700 block mb-1">Sewa Harian (Rp)</label>
          <input
            type="number"
            value={formData.rentalDaily}
            onChange={(e) => setFormData({ ...formData, rentalDaily: Number(e.target.value) })}
            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
          />
        </div>
        <div>
          <label className="font-semibold text-slate-700 block mb-1">Sewa Mingguan (Rp)</label>
          <input
            type="number"
            value={formData.rentalWeekly}
            onChange={(e) => setFormData({ ...formData, rentalWeekly: Number(e.target.value) })}
            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
          />
        </div>
        <div>
          <label className="font-semibold text-slate-700 block mb-1">Sewa Bulanan (Rp)</label>
          <input
            type="number"
            value={formData.rentalMonthly}
            onChange={(e) => setFormData({ ...formData, rentalMonthly: Number(e.target.value) })}
            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
          />
        </div>
        <div>
          <label className="font-semibold text-slate-700 block mb-1">Biaya Isi Ulang (Rp)</label>
          <input
            type="number"
            value={formData.refillPrice}
            onChange={(e) => setFormData({ ...formData, refillPrice: Number(e.target.value) })}
            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-bold text-emerald-600"
          />
        </div>
      </div>

      <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
        <div>
          <label className="font-semibold text-slate-700 block mb-1">Deposit Jaminan (Rp)</label>
          <input
            type="number"
            value={formData.depositAmount}
            onChange={(e) => setFormData({ ...formData, depositAmount: Number(e.target.value) })}
            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-bold text-amber-600"
          />
        </div>
        <div>
          <label className="font-semibold text-slate-700 block mb-1">Biaya Antar Standard</label>
          <input
            type="number"
            value={formData.deliveryFee}
            onChange={(e) => setFormData({ ...formData, deliveryFee: Number(e.target.value) })}
            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
          />
        </div>
      </div>

      <button
        onClick={() => onSave(formData)}
        className="w-full py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-bold text-xs shadow-sm flex items-center justify-center gap-1.5"
      >
        <Save className="w-3.5 h-3.5" /> Simpan Tarif {size}
      </button>
    </div>
  );
};
