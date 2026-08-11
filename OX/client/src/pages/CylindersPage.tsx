import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { Cylinder, CylinderSize, CylinderStatus, CylinderType } from '../types';
import { useAuth } from '../context/AuthContext';
import { Search, Plus, Cylinder as CylinderIcon, QrCode, AlertCircle, Edit, Trash2, X, Filter } from 'lucide-react';
import { QRScannerModal } from '../components/QRScannerModal';

export const CylindersPage: React.FC = () => {
  const { activeBranchId } = useAuth();
  const [cylinders, setCylinders] = useState<Cylinder[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [sizeFilter, setSizeFilter] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [loading, setLoading] = useState(true);

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [selectedQrSerial, setSelectedQrSerial] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    serialNumber: '',
    size: '1m3' as CylinderSize,
    type: 'medis' as CylinderType,
    status: 'FULL' as CylinderStatus,
    hydrotestDate: '',
    serviceDate: '',
    condition: 'Bagus',
    purchasePrice: '',
    notes: '',
  });

  const fetchCylinders = () => {
    setLoading(true);
    let url = `/cylinders?branchId=${activeBranchId}&search=${search}`;
    if (statusFilter) url += `&status=${statusFilter}`;
    if (sizeFilter) url += `&size=${sizeFilter}`;
    if (typeFilter) url += `&type=${typeFilter}`;

    api.get(url)
      .then((res) => setCylinders(res.data))
      .catch((err) => console.error('Fetch cylinders error:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchCylinders();
  }, [activeBranchId, search, statusFilter, sizeFilter, typeFilter]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData({
      serialNumber: `OXY-MED-1M3-${String(cylinders.length + 1).padStart(3, '0')}`,
      size: '1m3',
      type: 'medis',
      status: 'FULL',
      hydrotestDate: '2027-12-31',
      serviceDate: '2026-06-30',
      condition: 'Sangat Baik',
      purchasePrice: '1200000',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cyl: Cylinder) => {
    setEditingId(cyl.id);
    setFormData({
      serialNumber: cyl.serialNumber,
      size: cyl.size,
      type: cyl.type,
      status: cyl.status,
      hydrotestDate: cyl.hydrotestDate ? cyl.hydrotestDate.split('T')[0] : '',
      serviceDate: cyl.serviceDate ? cyl.serviceDate.split('T')[0] : '',
      condition: cyl.condition || 'Bagus',
      purchasePrice: cyl.purchasePrice ? String(cyl.purchasePrice) : '',
      notes: cyl.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/cylinders/${editingId}`, formData);
      } else {
        await api.post('/cylinders', { ...formData, branchId: activeBranchId });
      }
      setIsModalOpen(false);
      fetchCylinders();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Gagal menyimpan data tabung.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus tabung ini?')) return;
    try {
      await api.delete(`/cylinders/${id}`);
      fetchCylinders();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Gagal menghapus tabung.');
    }
  };

  const getStatusBadge = (status: CylinderStatus) => {
    switch (status) {
      case 'FULL':
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">FULL (Penuh)</span>;
      case 'EMPTY':
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700">EMPTY (Kosong)</span>;
      case 'RENTED':
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-100 text-sky-700">RENTED (Disewa)</span>;
      case 'SERVICE':
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-100 text-purple-700">SERVICE (Perbaikan)</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700">LOST (Hilang)</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Stok Tabung Oksigen</h1>
          <p className="text-xs text-slate-500">Kelola inventaris tabung medis & industri, QR barcode, dan jadwal hydrotest</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsQrModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-semibold text-xs shadow-sm"
          >
            <QrCode className="w-4 h-4 text-emerald-400" /> Scan QR Tabung
          </button>
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-1.5 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-bold text-xs shadow-lg shadow-sky-600/30"
          >
            <Plus className="w-4 h-4" /> Tambah Tabung
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari nomor seri tabung / QR Code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none"
          >
            <option value="">Semua Status</option>
            <option value="FULL">FULL (Penuh)</option>
            <option value="EMPTY">EMPTY (Kosong)</option>
            <option value="RENTED">RENTED (Disewa)</option>
            <option value="SERVICE">SERVICE (Servis)</option>
          </select>

          <select
            value={sizeFilter}
            onChange={(e) => setSizeFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none"
          >
            <option value="">Semua Ukuran</option>
            <option value="1m3">1 m³</option>
            <option value="1.5m3">1.5 m³</option>
            <option value="2m3">2 m³</option>
            <option value="6m3">6 m³</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none"
          >
            <option value="">Semua Tipe</option>
            <option value="medis">Medis</option>
            <option value="industri">Industri</option>
          </select>
        </div>
      </div>

      {/* Cylinder Inventory Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">Memuat stok tabung...</div>
        ) : cylinders.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">Tidak ada tabung ditemukan.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-4">Nomor Seri & QR</th>
                  <th className="p-4">Ukuran & Tipe</th>
                  <th className="p-4">Status Inventaris</th>
                  <th className="p-4">Tgl Hydrotest</th>
                  <th className="p-4">Kondisi Fisik</th>
                  <th className="p-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {cylinders.map((cyl) => {
                  const hydrotestDateStr = cyl.hydrotestDate ? new Date(cyl.hydrotestDate).toLocaleDateString('id-ID') : '-';
                  const isHydrotestSoon = cyl.hydrotestDate && new Date(cyl.hydrotestDate) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

                  return (
                    <tr key={cyl.id} className="hover:bg-slate-50">
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
                            <CylinderIcon className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="font-mono font-bold text-slate-900 text-sm">{cyl.serialNumber}</p>
                            <p className="text-[10px] text-slate-400 font-mono">{cyl.qrCode}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="font-bold text-slate-800">Tabung {cyl.size}</span>
                        <p className="text-[11px] text-slate-500 capitalize">{cyl.type}</p>
                      </td>
                      <td className="p-4">{getStatusBadge(cyl.status)}</td>
                      <td className="p-4">
                        <span className={`font-mono text-xs ${isHydrotestSoon ? 'text-amber-600 font-bold flex items-center gap-1' : 'text-slate-600'}`}>
                          {isHydrotestSoon && <AlertCircle className="w-3.5 h-3.5" />}
                          {hydrotestDateStr}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="text-slate-700">{cyl.condition}</span>
                      </td>
                      <td className="p-4 text-right space-x-1">
                        <button
                          onClick={() => setSelectedQrSerial(cyl.serialNumber)}
                          className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg"
                          title="Lihat Kode QR"
                        >
                          <QrCode className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(cyl)}
                          className="p-1.5 text-slate-500 hover:text-sky-600 hover:bg-sky-50 rounded-lg"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(cyl.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                          title="Hapus"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Camera / Scan Modal */}
      <QRScannerModal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        onSelectCylinderSerial={(serial) => {
          setSearch(serial);
          setIsQrModalOpen(false);
        }}
      />

      {/* QR Code Single Preview Modal */}
      {selectedQrSerial && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center border border-slate-100 shadow-2xl">
            <h3 className="font-bold text-slate-800 text-sm mb-1">Kode QR Tabung Oksigen</h3>
            <p className="text-xs font-mono font-bold text-sky-600">{selectedQrSerial}</p>

            <div className="my-6 p-4 bg-slate-50 border border-slate-200 rounded-2xl inline-block">
              <div className="w-44 h-44 bg-slate-950 rounded-xl flex flex-col items-center justify-center text-white font-mono text-xs border-4 border-white shadow-inner">
                <QrCode className="w-24 h-24 text-emerald-400" />
                <span className="mt-2 text-[10px] text-slate-300">QR-{selectedQrSerial}</span>
              </div>
            </div>

            <button
              onClick={() => setSelectedQrSerial(null)}
              className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Modal Add/Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="font-bold text-slate-900 text-base">
                {editingId ? 'Edit Tabung Oksigen' : 'Tambah Tabung Baru'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-slate-400 hover:bg-slate-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Nomor Seri Tabung *</label>
                <input
                  type="text"
                  required
                  value={formData.serialNumber}
                  onChange={(e) => setFormData({ ...formData, serialNumber: e.target.value })}
                  className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Ukuran Tabung *</label>
                  <select
                    value={formData.size}
                    onChange={(e) => setFormData({ ...formData, size: e.target.value as any })}
                    className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="1m3">1 m³</option>
                    <option value="1.5m3">1.5 m³</option>
                    <option value="2m3">2 m³</option>
                    <option value="6m3">6 m³</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Jenis Peruntukan *</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="medis">Medis</option>
                    <option value="industri">Industri</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Status Stok *</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="FULL">FULL (Penuh Siap Sewa)</option>
                    <option value="EMPTY">EMPTY (Kosong)</option>
                    <option value="RENTED">RENTED (Disewa)</option>
                    <option value="SERVICE">SERVICE (Dalam Perbaikan)</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Tanggal Hydrotest</label>
                  <input
                    type="date"
                    value={formData.hydrotestDate}
                    onChange={(e) => setFormData({ ...formData, hydrotestDate: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500"
                  />
                </div>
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
                  className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg font-bold shadow-sm"
                >
                  Simpan Tabung
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
