import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Rental } from '../types';
import { useAuth } from '../context/AuthContext';
import { QrCode, RotateCcw, Search, AlertCircle, DollarSign, CheckCircle2, Share2 } from 'lucide-react';
import { QRScannerModal } from '../components/QRScannerModal';
import { generateWhatsAppLink, WhatsAppTemplates } from '../services/whatsappService';

export const ReturnsPage: React.FC = () => {
  const { activeBranchId } = useAuth();
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [selectedRentalId, setSelectedRentalId] = useState<string>('');
  const [selectedRental, setSelectedRental] = useState<Rental | null>(null);

  // Form State
  const [lateFeePerDay, setLateFeePerDay] = useState<number>(30000);
  const [damageFee, setDamageFee] = useState<number>(0);
  const [returnItemsState, setReturnItemsState] = useState<{ cylinderId: string; conditionOnReturn: string; statusAfterReturn: string }[]>([]);
  const [notes, setNotes] = useState('');

  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [resultReturn, setResultReturn] = useState<any>(null);

  useEffect(() => {
    // Load ACTIVE or OVERDUE rentals
    api.get(`/rentals?branchId=${activeBranchId}`)
      .then((res) => {
        const activeOnly = res.data.filter((r: Rental) => r.status === 'ACTIVE' || r.status === 'OVERDUE');
        setRentals(activeOnly);
      })
      .catch((err) => console.error('Fetch active rentals error:', err));
  }, [activeBranchId]);

  useEffect(() => {
    if (selectedRentalId) {
      const r = rentals.find((item) => item.id === selectedRentalId);
      if (r) {
        setSelectedRental(r);
        setReturnItemsState(
          r.rentalItems.map((item) => ({
            cylinderId: item.cylinderId,
            conditionOnReturn: 'Bagus',
            statusAfterReturn: 'EMPTY',
          }))
        );
      }
    } else {
      setSelectedRental(null);
      setReturnItemsState([]);
    }
  }, [selectedRentalId, rentals]);

  // Calculations
  let lateDays = 0;
  if (selectedRental) {
    const returnDate = new Date();
    const dueDate = new Date(selectedRental.dueDate);
    if (returnDate > dueDate) {
      const diffTime = Math.abs(returnDate.getTime() - dueDate.getTime());
      lateDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }
  }

  const calculatedLateFee = lateDays * Number(lateFeePerDay);
  const deductions = calculatedLateFee + Number(damageFee);
  const initialDeposit = selectedRental ? selectedRental.depositAmount : 0;
  const depositRefund = Math.max(0, initialDeposit - deductions);
  const extraTotal = deductions > initialDeposit ? deductions - initialDeposit : 0;

  const handleSubmitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRental) {
      alert('Pilih transaksi sewa terlebih dahulu.');
      return;
    }

    try {
      const payload = {
        rentalId: selectedRental.id,
        returnItems: returnItemsState,
        lateFeePerDay,
        damageFee,
        notes,
      };

      const res = await api.post('/returns', payload);
      setResultReturn(res.data);
      alert('Pengembalian tabung berhasil diproses!');

      // Reset
      setSelectedRentalId('');
      setSelectedRental(null);
      // Refresh rentals
      api.get(`/rentals?branchId=${activeBranchId}`).then((r) => {
        setRentals(r.data.filter((item: Rental) => item.status === 'ACTIVE' || item.status === 'OVERDUE'));
      });
    } catch (err: any) {
      alert(err.response?.data?.error || 'Gagal memproses pengembalian tabung.');
    }
  };

  const handleScanSerial = (serial: string) => {
    const found = rentals.find((r) => r.rentalItems.some((item) => item.cylinder.serialNumber === serial || item.cylinder.qrCode === serial));
    if (found) {
      setSelectedRentalId(found.id);
    } else {
      alert(`Transaksi sewa aktif dengan tabung seri ${serial} tidak ditemukan.`);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Pengembalian Tabung Oksigen</h1>
        <p className="text-xs text-slate-500">Scan QR tabung, hitung denda keterlambatan otomatis, dan cairkan deposit</p>
      </div>

      <form onSubmit={handleSubmitReturn} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* Step 1: Select Rental */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-sky-600 text-white text-xs flex items-center justify-center font-bold">1</span>
                <span>Cari / Scan Tabung Penyewa</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsQrModalOpen(true)}
                className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold"
              >
                <QrCode className="w-3.5 h-3.5 text-emerald-400" /> Scan QR Tabung
              </button>
            </div>

            <select
              value={selectedRentalId}
              onChange={(e) => setSelectedRentalId(e.target.value)}
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
            >
              <option value="">-- Pilih Transaksi Sewa Aktif --</option>
              {rentals.map((r) => (
                <option key={r.id} value={r.id}>
                  #{r.invoiceNumber} • {r.customer.name} (Tgl Kembali: {new Date(r.dueDate).toLocaleDateString('id-ID')})
                </option>
              ))}
            </select>

            {selectedRental && (
              <div className="p-4 bg-sky-50 border border-sky-100 rounded-2xl text-xs space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-sky-900 text-sm">{selectedRental.customer.name}</span>
                  <span className="font-mono font-bold text-sky-700">#{selectedRental.invoiceNumber}</span>
                </div>
                <p className="text-sky-800">Alamat: {selectedRental.customer.address}</p>
                <div className="flex gap-4 pt-2 border-t border-sky-200/60 font-semibold text-sky-900">
                  <span>Tgl Mulai: {new Date(selectedRental.startDate).toLocaleDateString('id-ID')}</span>
                  <span>Tgl Jatuh Tempo: {new Date(selectedRental.dueDate).toLocaleDateString('id-ID')}</span>
                </div>
              </div>
            )}
          </div>

          {/* Step 2: Physical Condition Assessment */}
          {selectedRental && (
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-sky-600 text-white text-xs flex items-center justify-center font-bold">2</span>
                <span>Evaluasi Kondisi Fisik Tabung</span>
              </h3>

              <div className="space-y-3">
                {selectedRental.rentalItems.map((item, idx) => (
                  <div key={item.id} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div>
                      <p className="font-mono font-bold text-slate-900 text-xs">{item.cylinder.serialNumber}</p>
                      <p className="text-[11px] text-slate-500">Tabung {item.cylinder.size} ({item.cylinder.type})</p>
                    </div>

                    <div className="flex items-center gap-3 text-xs w-full sm:w-auto">
                      <div>
                        <label className="text-[10px] font-semibold text-slate-500 block mb-1">Kondisi Tabung</label>
                        <select
                          value={returnItemsState[idx]?.conditionOnReturn || 'Bagus'}
                          onChange={(e) => {
                            const updated = [...returnItemsState];
                            const cond = e.target.value;
                            updated[idx].conditionOnReturn = cond;
                            updated[idx].statusAfterReturn = cond === 'Rusak' ? 'SERVICE' : cond === 'Hilang' ? 'LOST' : 'EMPTY';
                            setReturnItemsState(updated);
                          }}
                          className="p-2 border border-slate-300 rounded-lg text-xs font-medium"
                        >
                          <option value="Bagus">Bagus & Utuh</option>
                          <option value="Baret Ringan">Baret Ringan</option>
                          <option value="Rusak">Rusak (Perlu Servis)</option>
                          <option value="Hilang">Hilang / Cacat Berat</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-semibold text-slate-500 block mb-1">Status Setelah Kembali</label>
                        <select
                          value={returnItemsState[idx]?.statusAfterReturn || 'EMPTY'}
                          onChange={(e) => {
                            const updated = [...returnItemsState];
                            updated[idx].statusAfterReturn = e.target.value;
                            setReturnItemsState(updated);
                          }}
                          className="p-2 border border-slate-300 rounded-lg text-xs font-medium"
                        >
                          <option value="EMPTY">EMPTY (Masuk Gudang Kosong)</option>
                          <option value="SERVICE">SERVICE (Bawa ke Bengkel)</option>
                          <option value="LOST">LOST (Hilang)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right 1 Column - Fine & Deposit Refund Calculator */}
        <div className="space-y-6">
          <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-xl space-y-4">
            <h3 className="font-extrabold text-base border-b border-slate-800 pb-3 flex items-center justify-between">
              <span>Perhitungan Deposit & Denda</span>
              <DollarSign className="w-5 h-5 text-emerald-400" />
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center text-slate-300">
                <span>Total Deposit Awal Ditahan:</span>
                <span className="font-bold text-amber-400 text-sm">{formatCurrency(initialDeposit)}</span>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Keterlambatan: <span className="text-rose-400 font-bold">{lateDays} Hari</span>
                </label>
                <div className="flex gap-2 items-center">
                  <span className="text-[10px] text-slate-400">Tarif Denda/Hari:</span>
                  <input
                    type="number"
                    value={lateFeePerDay}
                    onChange={(e) => setLateFeePerDay(Number(e.target.value))}
                    className="w-full p-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  />
                </div>
                <p className="text-[10px] text-rose-400 mt-1 font-semibold">
                  Total Denda Keterlambatan: {formatCurrency(calculatedLateFee)}
                </p>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">Biaya Kerusakan / Ganti Rugi</label>
                <input
                  type="number"
                  value={damageFee}
                  onChange={(e) => setDamageFee(Number(e.target.value))}
                  className="w-full p-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 space-y-2">
                <div className="flex justify-between items-center text-sm font-extrabold">
                  <span className="text-slate-300">PENGEMBALIAN DEPOSIT:</span>
                  <span className="text-emerald-400 text-lg font-black">{formatCurrency(depositRefund)}</span>
                </div>

                {extraTotal > 0 && (
                  <div className="flex justify-between items-center text-xs font-bold text-rose-400">
                    <span>Kekurangan Bayar Denda:</span>
                    <span>{formatCurrency(extraTotal)}</span>
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={!selectedRental}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-600/40 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <RotateCcw className="w-4 h-4" /> Memproses Pengembalian
            </button>
          </div>

          {resultReturn && selectedRental && (
            <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl text-xs space-y-2">
              <h4 className="font-bold text-emerald-800 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Tanda Terima Pengembalian Sukses
              </h4>
              <p className="text-emerald-700">Deposit dikembalikan: <strong>{formatCurrency(resultReturn.depositRefund)}</strong></p>
              <a
                href={generateWhatsAppLink(
                  selectedRental.customer.phone,
                  WhatsAppTemplates.returnConfirmation(selectedRental.customer.name, selectedRental.invoiceNumber, resultReturn.depositRefund)
                )}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white rounded-lg font-semibold text-xs"
              >
                <Share2 className="w-3.5 h-3.5" /> Kirim Bukti WA
              </a>
            </div>
          )}
        </div>
      </form>

      <QRScannerModal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        onSelectCylinderSerial={handleScanSerial}
      />
    </div>
  );
};
