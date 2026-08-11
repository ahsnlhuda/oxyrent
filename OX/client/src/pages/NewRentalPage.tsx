import { useState, useEffect } from 'react';
import api from '../services/api';
import { Customer, Cylinder, PriceList, Rental } from '../types';
import { useAuth } from '../context/AuthContext';
import { QrCode, Trash2, Plus, Calendar, DollarSign, FileText, CheckCircle, Truck, Building2 } from 'lucide-react';

import { QRScannerModal } from '../components/QRScannerModal';
import { InvoiceModal } from '../components/InvoiceModal';

export const NewRentalPage: React.FC = () => {
  const { activeBranchId } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [availableCylinders, setAvailableCylinders] = useState<Cylinder[]>([]);
  const [priceLists, setPriceLists] = useState<PriceList[]>([]);

  // Form State
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedCylinderIds, setSelectedCylinderIds] = useState<string[]>([]);
  const [rentalType, setRentalType] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY'>('DAILY');
  const [fulfillmentMethod, setFulfillmentMethod] = useState<'DIKIRIM' | 'DIAMBIL_SENDIRI'>('DIKIRIM');
  const [duration, setDuration] = useState<number>(1);
  const [deliveryFee, setDeliveryFee] = useState<number>(25000);
  const [discount, setDiscount] = useState<number>(0);
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'BANK_TRANSFER' | 'QRIS' | 'TEMPO'>('CASH');
  const [needsDelivery, setNeedsDelivery] = useState<boolean>(true);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');


  // Modals
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [accessoriesList, setAccessoriesList] = useState<any[]>([]);
  const [selectedAccessories, setSelectedAccessories] = useState<{ [id: string]: { qty: number; isRented: boolean } }>({});
  const [createdRental, setCreatedRental] = useState<Rental | null>(null);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);

  useEffect(() => {
    // Load Customers
    api.get(`/customers?branchId=${activeBranchId}`).then((res) => setCustomers(res.data));
    // Load Available Cylinders (FULL)
    api.get(`/cylinders?branchId=${activeBranchId}&status=FULL`).then((res) => setAvailableCylinders(res.data));
    // Load Price List
    api.get(`/price-lists?branchId=${activeBranchId}`).then((res) => setPriceLists(res.data));
    // Load Accessories
    api.get(`/accessories?branchId=${activeBranchId}`).then((res) => setAccessoriesList(res.data));
  }, [activeBranchId]);

  // When customer changes, update delivery address
  useEffect(() => {
    if (selectedCustomerId) {
      const cust = customers.find((c) => c.id === selectedCustomerId);
      if (cust) setDeliveryAddress(cust.address);
    }
  }, [selectedCustomerId]);

  // Calculations
  const selectedCylinders = availableCylinders.filter((c) => selectedCylinderIds.includes(c.id));

  let subtotal = 0;
  let depositAmount = 0;

  selectedCylinders.forEach((cyl) => {
    const pl = priceLists.find((p) => p.cylinderSize === cyl.size);
    let rate = 30000;
    let dep = 500000;
    if (pl) {
      dep = pl.depositAmount;
      if (rentalType === 'WEEKLY') rate = pl.rentalWeekly;
      else if (rentalType === 'MONTHLY') rate = pl.rentalMonthly;
      else rate = pl.rentalDaily;
    }
    subtotal += rate * duration;
    depositAmount += dep;
  });

  // Calculate selected accessories price
  Object.keys(selectedAccessories).forEach((accId) => {
    const item = selectedAccessories[accId];
    const accObj = accessoriesList.find((a) => a.id === accId);
    if (accObj && item.qty > 0) {
      const unitPrice = item.isRented ? accObj.rentalPrice * duration : accObj.salePrice;
      subtotal += unitPrice * item.qty;
    }
  });

  const totalAmount = subtotal + Number(deliveryFee) - Number(discount) + depositAmount;


  // Auto set paidAmount to total when full pay selected
  const handleSetFullPay = () => {
    setPaidAmount(totalAmount);
  };

  const handleAddCylinder = (serialOrId: string) => {
    const cyl = availableCylinders.find((c) => c.id === serialOrId || c.serialNumber === serialOrId || c.qrCode === serialOrId);
    if (!cyl) {
      alert('Tabung tidak ditemukan atau status tidak FULL.');
      return;
    }
    if (!selectedCylinderIds.includes(cyl.id)) {
      setSelectedCylinderIds([...selectedCylinderIds, cyl.id]);
    }
  };

  const handleRemoveCylinder = (id: string) => {
    setSelectedCylinderIds(selectedCylinderIds.filter((item) => item !== id));
  };

  const handleSubmitRental = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerId) {
      alert('Pilih pelanggan terlebih dahulu.');
      return;
    }
    if (selectedCylinderIds.length === 0) {
      alert('Pilih minimal 1 tabung oksigen untuk disewa.');
      return;
    }

    try {
      const formattedAccessories = Object.keys(selectedAccessories)
        .filter((accId) => selectedAccessories[accId].qty > 0)
        .map((accId) => ({
          accessoryId: accId,
          qty: selectedAccessories[accId].qty,
          isRented: selectedAccessories[accId].isRented,
        }));

      const payload = {
        customerId: selectedCustomerId,
        cylinderIds: selectedCylinderIds,
        accessories: formattedAccessories,
        rentalType,
        fulfillmentMethod,
        duration,
        deliveryFee: fulfillmentMethod === 'DIKIRIM' ? deliveryFee : 0,
        discount,
        paidAmount,
        paymentMethod,
        needsDelivery: fulfillmentMethod === 'DIKIRIM',
        deliveryAddress,
        notes,
      };



      const res = await api.post('/rentals', payload);
      // Fetch fresh rental details for invoice preview
      const rentalRes = await api.get(`/rentals/${res.data.rentalId}`);
      setCreatedRental(rentalRes.data);
      setIsInvoiceOpen(true);

      // Reset form
      setSelectedCylinderIds([]);
      setPaidAmount(0);
      setNotes('');
      // Reload available cylinders
      api.get(`/cylinders?branchId=${activeBranchId}&status=FULL`).then((res) => setAvailableCylinders(res.data));
    } catch (err: any) {
      alert(err.response?.data?.error || 'Gagal memproses transaksi sewa.');
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Transaksi Sewa Baru</h1>
        <p className="text-xs text-slate-500">Formulir pendaftaran penyewaan tabung oksigen medis & pengantaran</p>
      </div>

      <form onSubmit={handleSubmitRental} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns - Selection & Items */}
        <div className="lg:col-span-2 space-y-6">
          {/* Step 1: Customer Picker */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-sky-600 text-white text-xs flex items-center justify-center font-bold">1</span>
              <span>Pilih Pelanggan / Penyewa</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Cari Pelanggan *</label>
                <select
                  required
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
                >
                  <option value="">-- Pilih Pelanggan --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.phone}) - {c.city}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Alamat Antar Tabung</label>
                <input
                  type="text"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Alamat pengiriman..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Cylinder Selection */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-sky-600 text-white text-xs flex items-center justify-center font-bold">2</span>
                <span>Pilih Tabung Oksigen (Status FULL)</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsQrModalOpen(true)}
                className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold"
              >
                <QrCode className="w-3.5 h-3.5 text-emerald-400" /> Scan QR Kode
              </button>
            </div>

            <div className="flex gap-2">
              <select
                onChange={(e) => {
                  if (e.target.value) {
                    handleAddCylinder(e.target.value);
                    e.target.value = '';
                  }
                }}
                className="flex-1 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
              >
                <option value="">-- Pilih dari Daftar Tabung Penuh --</option>
                {availableCylinders.map((cyl) => (
                  <option key={cyl.id} value={cyl.id} disabled={selectedCylinderIds.includes(cyl.id)}>
                    {cyl.serialNumber} • Tabung {cyl.size} ({cyl.type})
                  </option>
                ))}
              </select>
            </div>

            {/* Selected Cylinders Table */}
            {selectedCylinders.length > 0 ? (
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="p-3">No Seri Tabung</th>
                      <th className="p-3">Ukuran & Tipe</th>
                      <th className="p-3">Estimasi Deposit</th>
                      <th className="p-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {selectedCylinders.map((cyl) => {
                      const pl = priceLists.find((p) => p.cylinderSize === cyl.size);
                      const dep = pl ? pl.depositAmount : 500000;
                      return (
                        <tr key={cyl.id} className="hover:bg-slate-50">
                          <td className="p-3 font-mono font-bold text-slate-800">{cyl.serialNumber}</td>
                          <td className="p-3">Tabung {cyl.size} ({cyl.type})</td>
                          <td className="p-3 font-semibold text-slate-700">{formatCurrency(dep)}</td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveCylinder(cyl.id)}
                              className="p-1 text-rose-600 hover:bg-rose-50 rounded-lg"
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
          ) : (
            <div className="p-6 border-2 border-dashed border-slate-200 rounded-2xl text-center text-xs text-slate-400">
              Belum ada tabung terpilih. Pilih dari dropdown di atas atau gunakan scanner QR.
            </div>
          )}

          {/* Opsi Tambahan: Alat Pendamping Oksigen */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>Alat Pendamping & Aksesoris Oksigen (Opsional)</span>
              </h4>
              <span className="text-[11px] text-slate-400">Regulator, Troli, Selang, Masker, Oximeter</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {accessoriesList.map((acc) => {
                const current = selectedAccessories[acc.id] || { qty: 0, isRented: acc.isRentable };
                const isSelected = current.qty > 0;
                return (
                  <div
                    key={acc.id}
                    className={`p-3 rounded-2xl border transition-all ${
                      isSelected ? 'bg-sky-50/80 border-sky-300 ring-2 ring-sky-500/20' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-bold text-slate-900">{acc.name}</p>
                        <p className="text-[10px] text-slate-500">
                          Sewa: <span className="font-semibold text-emerald-600">{formatCurrency(acc.rentalPrice)}</span> • Beli Putus: <span className="font-semibold text-slate-700">{formatCurrency(acc.salePrice)}</span>
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedAccessories({
                              ...selectedAccessories,
                              [acc.id]: { qty: 1, isRented: acc.isRentable },
                            });
                          } else {
                            const updated = { ...selectedAccessories };
                            delete updated[acc.id];
                            setSelectedAccessories(updated);
                          }
                        }}
                        className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500 mt-1 cursor-pointer"
                      />
                    </div>

                    {isSelected && (
                      <div className="flex items-center justify-between pt-2 border-t border-sky-100 text-[11px]">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-600">Opsi:</span>
                          <select
                            value={current.isRented ? 'sewa' : 'beli'}
                            onChange={(e) => {
                              setSelectedAccessories({
                                ...selectedAccessories,
                                [acc.id]: { ...current, isRented: e.target.value === 'sewa' },
                              });
                            }}
                            className="p-1 bg-white border border-sky-200 rounded font-semibold text-sky-800"
                          >
                            {acc.isRentable && <option value="sewa">Sewa Ditambah</option>}
                            <option value="beli">Beli Putus</option>
                          </select>
                        </div>

                        <div className="flex items-center gap-1">
                          <span className="font-semibold text-slate-600">Qty:</span>
                          <input
                            type="number"
                            min={1}
                            max={acc.stock}
                            value={current.qty}
                            onChange={(e) => {
                              setSelectedAccessories({
                                ...selectedAccessories,
                                [acc.id]: { ...current, qty: Math.max(1, parseInt(e.target.value) || 1) },
                              });
                            }}
                            className="w-12 p-1 bg-white border border-sky-200 rounded text-center font-bold"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>


          {/* Step 3: Durasi Sewa & Metode Penyerahan */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-sky-600 text-white text-xs flex items-center justify-center font-bold">3</span>
              <span>Durasi Sewa & Metode Penyerahan Tabung</span>
            </h3>

            {/* Radio Option: Dikirim vs Diambil Sendiri */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-2">Metode Penyerahan Tabung *</label>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setFulfillmentMethod('DIKIRIM');
                    setDeliveryFee(25000);
                  }}
                  className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                    fulfillmentMethod === 'DIKIRIM'
                      ? 'bg-sky-50 border-sky-400 ring-2 ring-sky-500/20 font-bold text-sky-900'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <Truck className="w-5 h-5 text-sky-600 shrink-0" />
                  <div>
                    <p className="font-bold">Dikirim Kurir</p>
                    <p className="text-[10px] text-slate-400 font-normal">Antar ke alamat pelanggan via Kurir</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFulfillmentMethod('DIAMBIL_SENDIRI');
                    setDeliveryFee(0);
                  }}
                  className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                    fulfillmentMethod === 'DIAMBIL_SENDIRI'
                      ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-500/20 font-bold text-emerald-900'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <Building2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <p className="font-bold">Diambil Sendiri di Toko</p>
                    <p className="text-[10px] text-slate-400 font-normal">Pelanggan ambil langsung di counter cabang (Bebas Ongkir)</p>
                  </div>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Skema Tarif *</label>
                <select
                  value={rentalType}
                  onChange={(e) => setRentalType(e.target.value as any)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                >
                  <option value="DAILY">Harian</option>
                  <option value="WEEKLY">Mingguan</option>
                  <option value="MONTHLY">Bulanan</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Durasi Sewa *</label>
                <input
                  type="number"
                  min={1}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  {fulfillmentMethod === 'DIKIRIM' ? 'Biaya Pengantar Kurir (Rp)' : 'Biaya Pengantar (Bebas Ongkir)'}
                </label>
                <input
                  type="number"
                  disabled={fulfillmentMethod === 'DIAMBIL_SENDIRI'}
                  value={fulfillmentMethod === 'DIKIRIM' ? deliveryFee : 0}
                  onChange={(e) => setDeliveryFee(Number(e.target.value))}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium disabled:opacity-50"
                />
              </div>
            </div>

            {fulfillmentMethod === 'DIKIRIM' && (
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Alamat Pengantaran Kurir</label>
                <input
                  type="text"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Jl. Raya Pasar Minggu No. 45, Jakarta Selatan"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Catatan Transaksi / Instruksi</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Titipkan di satpam / Diambil Bapak Rian jam 2 siang"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

        </div>

        {/* Right 1 Column - Rincian & Summary */}
        <div className="space-y-6">
          <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-xl space-y-4">
            <h3 className="font-extrabold text-base border-b border-slate-800 pb-3 flex items-center justify-between">
              <span>Rincian Pembayaran</span>
              <DollarSign className="w-5 h-5 text-emerald-400" />
            </h3>

            <div className="space-y-2.5 text-xs text-slate-300">
              <div className="flex justify-between">
                <span>Subtotal Biaya Sewa ({selectedCylinders.length} Tabung):</span>
                <span className="font-semibold text-white">{formatCurrency(subtotal)}</span>
              </div>

              <div className="flex justify-between">
                <span>Deposit Jaminan Tabung:</span>
                <span className="font-semibold text-amber-400">{formatCurrency(depositAmount)}</span>
              </div>

              <div className="flex justify-between">
                <span>Biaya Pengantaran Kurir:</span>
                <span className="font-semibold text-white">{formatCurrency(deliveryFee)}</span>
              </div>

              {discount > 0 && (
                <div className="flex justify-between text-rose-400">
                  <span>Diskon Potongan:</span>
                  <span>- {formatCurrency(discount)}</span>
                </div>
              )}

              <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-sm font-black text-white">
                <span>TOTAL BAYAR:</span>
                <span className="text-xl text-emerald-400 font-extrabold">{formatCurrency(totalAmount)}</span>
              </div>
            </div>

            {/* Payment Status Input */}
            <div className="pt-4 border-t border-slate-800 space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">Metode Pembayaran</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                  className="w-full p-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                >
                  <option value="CASH">Tunai (Cash)</option>
                  <option value="QRIS">QRIS Standar</option>
                  <option value="BANK_TRANSFER">Transfer Bank BCA/Mandiri</option>
                  <option value="TEMPO">Tempo (Piutang)</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[11px] font-semibold text-slate-300">Jumlah Dibayar Sekarang</label>
                  <button
                    type="button"
                    onClick={handleSetFullPay}
                    className="text-[10px] text-sky-400 font-bold hover:underline"
                  >
                    Bayar Lunas
                  </button>
                </div>
                <input
                  type="number"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(Number(e.target.value))}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm font-bold text-emerald-400"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 bg-sky-600 hover:bg-sky-500 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg shadow-sky-600/40 transition-all flex items-center justify-center gap-2"
            >
              <CheckCircle className="w-4 h-4" /> Simpan Transaksi & Invoice
            </button>
          </div>
        </div>
      </form>

      {/* Camera Barcode Scanner Modal */}
      <QRScannerModal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        onSelectCylinderSerial={handleAddCylinder}
      />

      {/* Invoice PDF & Print Modal */}
      <InvoiceModal
        rental={createdRental}
        isOpen={isInvoiceOpen}
        onClose={() => setIsInvoiceOpen(false)}
      />
    </div>
  );
};
