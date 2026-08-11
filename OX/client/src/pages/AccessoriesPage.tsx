import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Stethoscope, Plus, Edit, Trash2, X, CheckCircle, Package } from 'lucide-react';

export interface AccessoryItem {
  id: string;
  branchId: string;
  name: string;
  code: string;
  category: string;
  stock: number;
  salePrice: number;
  rentalPrice: number;
  isRentable: boolean;
  isActive: boolean;
}

export const AccessoriesPage: React.FC = () => {
  const { activeBranchId } = useAuth();
  const [accessories, setAccessories] = useState<AccessoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    category: 'regulator',
    stock: 10,
    salePrice: 150000,
    rentalPrice: 20000,
    isRentable: true,
  });

  const fetchAccessories = () => {
    setLoading(true);
    api.get(`/accessories?branchId=${activeBranchId}`)
      .then((res) => setAccessories(res.data))
      .catch((err) => console.error('Fetch accessories error:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchAccessories();
  }, [activeBranchId]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData({
      name: '',
      code: `ACC-${Date.now().toString().slice(-4)}`,
      category: 'regulator',
      stock: 10,
      salePrice: 150000,
      rentalPrice: 20000,
      isRentable: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: AccessoryItem) => {
    setEditingId(item.id);
    setFormData({
      name: item.name,
      code: item.code,
      category: item.category,
      stock: item.stock,
      salePrice: item.salePrice,
      rentalPrice: item.rentalPrice,
      isRentable: item.isRentable,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/accessories/${editingId}`, formData);
      } else {
        await api.post('/accessories', { ...formData, branchId: activeBranchId });
      }
      setIsModalOpen(false);
      fetchAccessories();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Gagal menyimpan alat pendamping.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus alat pendamping ini?')) return;
    try {
      await api.delete(`/accessories/${id}`);
      fetchAccessories();
    } catch (err: any) {
      alert('Gagal menghapus.');
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Master Alat Pendamping & Aksesoris</h1>
          <p className="text-xs text-slate-500">Kelola stok & tarif regulator oksigen, troli tabung, selang nasal, masker, dan oximeter</p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="flex items-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-bold text-xs shadow-lg shadow-sky-600/30 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Tambah Alat Pendamping
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">Memuat alat pendamping...</div>
        ) : accessories.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">Belum ada alat pendamping terdaftar.</div>
        ) : (
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-4">Kode & Nama Alat</th>
                  <th className="p-4">Kategori</th>
                  <th className="p-4 text-center">Stok Inventaris</th>
                  <th className="p-4 text-right">Harga Sewa</th>
                  <th className="p-4 text-right">Harga Beli</th>
                  <th className="p-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {accessories.map((acc) => (
                  <tr key={acc.id} className="hover:bg-slate-50">
                    <td className="p-4">
                      <p className="font-bold text-slate-900 text-sm">{acc.name}</p>
                      <p className="text-[11px] text-slate-400 font-mono">Kode: {acc.code}</p>
                    </td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-sky-100 text-sky-700 uppercase">
                        {acc.category}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <span className={`font-extrabold text-sm ${acc.stock > 5 ? 'text-slate-800' : 'text-rose-600'}`}>
                        {acc.stock} Unit
                      </span>
                    </td>
                    <td className="p-4 text-right font-semibold text-emerald-600">
                      {acc.isRentable ? formatCurrency(acc.rentalPrice) : <span className="text-slate-400 text-[10px]">Tidak Disewakan</span>}
                    </td>
                    <td className="p-4 text-right font-bold text-slate-900">
                      {formatCurrency(acc.salePrice)}
                    </td>
                    <td className="p-4 text-right space-x-1">
                      <button
                        onClick={() => handleOpenEdit(acc)}
                        className="p-1.5 text-slate-500 hover:text-sky-600 hover:bg-sky-50 rounded-lg"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(acc.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Add/Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="font-bold text-slate-900 text-base">
                {editingId ? 'Edit Alat Pendamping' : 'Tambah Alat Pendamping Baru'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-slate-400 hover:bg-slate-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Nama Alat / Aksesoris *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Contoh: Regulator Oksigen Medis (Flowmeter)"
                  className="w-full p-2.5 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Kode *</label>
                  <input
                    type="text"
                    required
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Kategori *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-lg capitalize"
                  >
                    <option value="regulator">Regulator</option>
                    <option value="troli">Troli Tabung</option>
                    <option value="selang">Selang Cannula</option>
                    <option value="masker">Masker Oksigen</option>
                    <option value="oximeter">Pulse Oximeter</option>
                    <option value="aksesoris">Lain-lain</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Stok Unit *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: Number(e.target.value) })}
                    className="w-full p-2.5 border border-slate-300 rounded-lg font-bold"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Harga Beli (Rp)</label>
                  <input
                    type="number"
                    value={formData.salePrice}
                    onChange={(e) => setFormData({ ...formData, salePrice: Number(e.target.value) })}
                    className="w-full p-2.5 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Harga Sewa (Rp)</label>
                  <input
                    type="number"
                    value={formData.rentalPrice}
                    onChange={(e) => setFormData({ ...formData, rentalPrice: Number(e.target.value) })}
                    className="w-full p-2.5 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="isRentable"
                  checked={formData.isRentable}
                  onChange={(e) => setFormData({ ...formData, isRentable: e.target.checked })}
                  className="rounded text-sky-600 focus:ring-sky-500"
                />
                <label htmlFor="isRentable" className="font-semibold text-slate-700">
                  Dapat disewakan (selain dijual putus)
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg font-bold"
                >
                  Simpan Alat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
