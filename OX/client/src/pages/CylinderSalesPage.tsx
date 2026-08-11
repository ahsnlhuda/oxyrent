import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { Customer, Cylinder, CylinderSize, CylinderType } from '../types';
import { useAuth } from '../context/AuthContext';
import { ShoppingCart, PackagePlus, QrCode, Search, Trash2, CheckCircle, Printer, DollarSign, Store } from 'lucide-react';
import { QRScannerModal } from '../components/QRScannerModal';

export const CylinderSalesPage: React.FC = () => {
  const { activeBranchId } = useAuth();
  const [activeTab, setActiveTab] = useState<'penjualan' | 'pengadaan'>('penjualan');

  // Master Data
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [availableCylinders, setAvailableCylinders] = useState<Cylinder[]>([]);

  // Penjualan State (Sales to customer)
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedCylinderIds, setSelectedCylinderIds] = useState<string[]>([]);
  const [customPrices, setCustomPrices] = useState<{ [id: string]: number }>({});
  const [discount, setDiscount] = useState<number>(0);
  const [additionalFee, setAdditionalFee] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'BANK_TRANSFER' | 'QRIS'>('CASH');
  const [fulfillmentMethod, setFulfillmentMethod] = useState<'DIKIRIM' | 'DIAMBIL_SENDIRI'>('DIAMBIL_SENDIRI');
  const [notes, setNotes] = useState('');

  const [salesHistory, setSalesHistory] = useState<any[]>([]);

  // Pengadaan State (Restock purchase from supplier)
  const [supplierName, setSupplierName] = useState('PT Samator Oksigen Indonesia');
  const [purchaseSize, setPurchaseSize] = useState<CylinderSize>('1m3');
  const [purchaseType, setPurchaseType] = useState<CylinderType>('medis');
  const [purchaseQty, setPurchaseQty] = useState<number>(5);
  const [purchaseUnitPrice, setPurchaseUnitPrice] = useState<number>(1200000);
  const [purchaseNotes, setPurchaseNotes] = useState('');
  const [purchasesHistory, setPurchasesHistory] = useState<any[]>([]);

  // Scanner modal
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchData = () => {
    setLoading(true);
    api.get(`/customers?branchId=${activeBranchId}`).then((res) => setCustomers(res.data));
    api.get(`/cylinders?branchId=${activeBranchId}&status=FULL`).then((res) => setAvailableCylinders(res.data));
    api.get(`/sales?branchId=${activeBranchId}`).then((res) => setSalesHistory(res.data));
    api.get(`/purchases?branchId=${activeBranchId}`).then((res) => setPurchasesHistory(res.data)).finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
  }, [activeBranchId]);

  // Calculations for sales
  const selectedCylinders = availableCylinders.filter((c) => selectedCylinderIds.includes(c.id));
  let subtotal = 0;
  selectedCylinders.forEach((cyl) => {
    const defaultPrice = cyl.size === '6m3' ? 2500000 : cyl.size === '2m3' ? 1200000 : 900000;
    const price = customPrices[cyl.id] !== undefined ? customPrices[cyl.id] : defaultPrice;
    subtotal += price;
  });
  const totalAmount = subtotal + Number(additionalFee) - Number(discount);


  const handleAddCylinder = (serialOrId: string) => {
    const cyl = availableCylinders.find((c) => c.id === serialOrId || c.serialNumber === serialOrId || c.qrCode === serialOrId);
    if (!cyl) {
      alert('Tabung tidak ditemukan atau status bukan FULL.');
      return;
    }
    if (!selectedCylinderIds.includes(cyl.id)) {
      setSelectedCylinderIds([...selectedCylinderIds, cyl.id]);
    }
  };

  const handleRemoveCylinder = (id: string) => {
    setSelectedCylinderIds(selectedCylinderIds.filter((item) => item !== id));
  };

  const handleSubmitSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerId) {
      alert('Pilih pelanggan pembeli terlebih dahulu.');
      return;
    }
    if (selectedCylinderIds.length === 0) {
      alert('Pilih minimal 1 tabung untuk dijual.');
      return;
    }

    try {
      const payload = {
        customerId: selectedCustomerId,
        cylinderIds: selectedCylinderIds,
        salePrices: customPrices,
        discount,
        additionalFee,
        paymentMethod,
        fulfillmentMethod,
        notes,
      };



      const res = await api.post('/sales', payload);
      alert(`Penjualan tabung berhasil diselesaikan! Invoice #${res.data.sale.invoiceNumber}`);

      // Reset
      setSelectedCylinderIds([]);
      setCustomPrices({});
      setNotes('');
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Gagal memproses penjualan tabung.');
    }
  };

  const handleSubmitPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierName || !purchaseQty || !purchaseUnitPrice) {
      alert('Isi semua kolom pengadaan tabung.');
      return;
    }

    try {
      const payload = {
        supplierName,
        cylinderSize: purchaseSize,
        cylinderType: purchaseType,
        qty: purchaseQty,
        unitPrice: purchaseUnitPrice,
        notes: purchaseNotes,
      };

      const res = await api.post('/purchases', payload);
      alert(res.data.message);

      // Reset
      setPurchaseNotes('');
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Gagal mencatat pengadaan tabung.');
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Penjualan & Pengadaan Tabung Oksigen</h1>
        <p className="text-xs text-slate-500">Kelola transaksi jual-beli tabung putus ke pelanggan dan restock tabung baru dari supplier</p>
      </div>

      {/* Tabs Selector */}
      <div className="flex bg-slate-200/70 p-1.5 rounded-2xl w-fit text-xs font-bold">
        <button
          onClick={() => setActiveTab('penjualan')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl transition-all ${
            activeTab === 'penjualan' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ShoppingCart className="w-4 h-4 text-emerald-600" />
          <span>Penjualan Tabung (Ke Pelanggan)</span>
        </button>
        <button
          onClick={() => setActiveTab('pengadaan')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl transition-all ${
            activeTab === 'pengadaan' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <PackagePlus className="w-4 h-4 text-sky-600" />
          <span>Pengadaan Tabung Baru (Dari Supplier)</span>
        </button>
      </div>

      {/* Tab 1: Penjualan Tabung ke Pelanggan */}
      {activeTab === 'penjualan' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Customer & Cylinder Picker */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-slate-800 text-sm">Input Transaksi Penjualan Tabung</h3>
                <button
                  type="button"
                  onClick={() => setIsQrModalOpen(true)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold"
                >
                  <QrCode className="w-3.5 h-3.5 text-emerald-400" /> Scan QR Tabung
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Pilih Pelanggan Pembeli *</label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium"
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
                  <label className="font-semibold text-slate-700 block mb-1">Pilih Tabung Siap Jual (FULL)</label>
                  <select
                    onChange={(e) => {
                      if (e.target.value) {
                        handleAddCylinder(e.target.value);
                        e.target.value = '';
                      }
                    }}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                  >
                    <option value="">-- Pilih dari Stok FULL --</option>
                    {availableCylinders.map((cyl) => (
                      <option key={cyl.id} value={cyl.id} disabled={selectedCylinderIds.includes(cyl.id)}>
                        {cyl.serialNumber} • Tabung {cyl.size} ({cyl.type})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Selected Cylinders Table */}
              {selectedCylinders.length > 0 ? (
                <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                      <tr>
                        <th className="p-3">No. Seri Tabung</th>
                        <th className="p-3">Ukuran & Tipe</th>
                        <th className="p-3">Harga Jual (Rp)</th>
                        <th className="p-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {selectedCylinders.map((cyl) => {
                        const defaultPrice = cyl.size === '6m3' ? 2500000 : cyl.size === '2m3' ? 1200000 : 900000;
                        const currentPrice = customPrices[cyl.id] !== undefined ? customPrices[cyl.id] : defaultPrice;
                        return (
                          <tr key={cyl.id} className="hover:bg-slate-50">
                            <td className="p-3 font-mono font-bold text-slate-800">{cyl.serialNumber}</td>
                            <td className="p-3">Tabung {cyl.size} ({cyl.type})</td>
                            <td className="p-3">
                              <input
                                type="number"
                                value={currentPrice}
                                onChange={(e) => setCustomPrices({ ...customPrices, [cyl.id]: Number(e.target.value) })}
                                className="p-1.5 bg-slate-50 border border-slate-300 rounded-lg w-36 font-bold text-emerald-600"
                              />
                            </td>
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
                  Belum ada tabung terpilih untuk dijual.
                </div>
              )}
            </div>

            {/* Sales History */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="font-bold text-slate-800 text-sm">Riwayat Penjualan Tabung (Beli Putus)</h3>
              {salesHistory.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">Belum ada riwayat penjualan.</div>
              ) : (
                <div className="overflow-x-auto text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                      <tr>
                        <th className="p-3">Invoice</th>
                        <th className="p-3">Pelanggan</th>
                        <th className="p-3">Tanggal</th>
                        <th className="p-3">Metode</th>
                        <th className="p-3 text-right">Total Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {salesHistory.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50">
                          <td className="p-3 font-mono font-bold text-slate-800">#{s.invoiceNumber}</td>
                          <td className="p-3">{s.customer.name}</td>
                          <td className="p-3">{new Date(s.createdAt).toLocaleDateString('id-ID')}</td>
                          <td className="p-3"><span className="px-2 py-0.5 rounded bg-slate-100 font-bold">{s.paymentMethod}</span></td>
                          <td className="p-3 text-right font-bold text-emerald-600">{formatCurrency(s.totalAmount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Right Summary */}
          <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-xl space-y-4 h-fit">
            <h3 className="font-extrabold text-base border-b border-slate-800 pb-3 flex items-center justify-between">
              <span>Pembayaran Penjualan</span>
              <DollarSign className="w-5 h-5 text-emerald-400" />
            </h3>

            <div className="space-y-3 text-xs text-slate-300">
              <div className="flex justify-between">
                <span>Subtotal ({selectedCylinders.length} Tabung):</span>
                <span className="font-semibold text-white">{formatCurrency(subtotal)}</span>
              </div>

              <div>
                <label className="text-[11px] font-semibold block mb-1">Biaya Tambahan / Ongkir / Layanan (Rp)</label>
                <input
                  type="number"
                  value={additionalFee}
                  onChange={(e) => setAdditionalFee(Number(e.target.value))}
                  placeholder="0"
                  className="w-full p-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-emerald-400 font-bold"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold block mb-1">Diskon Potongan (Rp)</label>
                <input
                  type="number"
                  value={discount}
                  onChange={(e) => setDiscount(Number(e.target.value))}
                  className="w-full p-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                />
              </div>


              <div>
                <label className="text-[11px] font-semibold block mb-1">Metode Penyerahan Tabung</label>
                <select
                  value={fulfillmentMethod}
                  onChange={(e) => setFulfillmentMethod(e.target.value as any)}
                  className="w-full p-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                >
                  <option value="DIAMBIL_SENDIRI">Diambil Sendiri di Toko / Counter</option>
                  <option value="DIKIRIM">Dikirim Kurir ke Alamat Pelanggan</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold block mb-1">Metode Pembayaran</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                  className="w-full p-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                >
                  <option value="CASH">Tunai (Cash Desk)</option>
                  <option value="QRIS">QRIS Direct</option>
                  <option value="BANK_TRANSFER">Transfer Bank BCA/Mandiri</option>
                </select>
              </div>


              <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-sm font-black text-white">
                <span>TOTAL HARGA:</span>
                <span className="text-xl text-emerald-400 font-extrabold">{formatCurrency(totalAmount)}</span>
              </div>
            </div>

            <button
              onClick={handleSubmitSale}
              disabled={selectedCylinders.length === 0}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-600/40 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <CheckCircle className="w-4 h-4" /> Proses Penjualan Tabung
            </button>
          </div>
        </div>
      )}

      {/* Tab 2: Pengadaan Tabung Baru dari Supplier */}
      {activeTab === 'pengadaan' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2 border-b border-slate-100 pb-3">
              <PackagePlus className="w-4 h-4 text-sky-600" />
              <span>Form Restock Tabung Baru</span>
            </h3>

            <form onSubmit={handleSubmitPurchase} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Nama Supplier / Vendor *</label>
                <input
                  type="text"
                  required
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  placeholder="PT Samator Oksigen Indonesia"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Ukuran Tabung *</label>
                  <select
                    value={purchaseSize}
                    onChange={(e) => setPurchaseSize(e.target.value as any)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="1m3">1 m³</option>
                    <option value="1.5m3">1.5 m³</option>
                    <option value="2m3">2 m³</option>
                    <option value="6m3">6 m³</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Peruntukan *</label>
                  <select
                    value={purchaseType}
                    onChange={(e) => setPurchaseType(e.target.value as any)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="medis">Medis</option>
                    <option value="industri">Industri</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Jumlah Qty (Unit) *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={purchaseQty}
                    onChange={(e) => setPurchaseQty(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Harga Beli Satuan (Rp) *</label>
                  <input
                    type="number"
                    required
                    value={purchaseUnitPrice}
                    onChange={(e) => setPurchaseUnitPrice(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sky-700"
                  />
                </div>
              </div>

              <div className="p-3 bg-sky-50 border border-sky-100 rounded-xl flex justify-between items-center text-xs font-extrabold text-sky-900">
                <span>TOTAL MODAL PENGADAAN:</span>
                <span>{formatCurrency(purchaseQty * purchaseUnitPrice)}</span>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-extrabold text-xs shadow-lg shadow-sky-600/30 transition-all flex items-center justify-center gap-1.5"
              >
                <PackagePlus className="w-4 h-4" /> Simpan & Otomatis Tambah Stok FULL
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-800 text-sm">Riwayat Pengadaan Tabung Dari Supplier</h3>

            {purchasesHistory.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">Belum ada riwayat pengadaan.</div>
            ) : (
              <div className="overflow-x-auto text-xs">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="p-3">No. PO</th>
                      <th className="p-3">Supplier</th>
                      <th className="p-3">Ukuran & Type</th>
                      <th className="p-3 text-center">Qty</th>
                      <th className="p-3 text-right">Harga Satuan</th>
                      <th className="p-3 text-right">Total Biaya</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {purchasesHistory.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="p-3 font-mono font-bold text-slate-800">#{p.purchaseNumber}</td>
                        <td className="p-3">{p.supplierName}</td>
                        <td className="p-3 font-semibold">{p.cylinderSize} ({p.cylinderType})</td>
                        <td className="p-3 text-center font-bold text-sky-700">{p.qty} Unit</td>
                        <td className="p-3 text-right">{formatCurrency(p.unitPrice)}</td>
                        <td className="p-3 text-right font-bold text-slate-900">{formatCurrency(p.totalPrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      <QRScannerModal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        onSelectCylinderSerial={handleAddCylinder}
      />
    </div>
  );
};
