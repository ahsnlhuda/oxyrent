import React from 'react';
import { Rental } from '../types';
import { generateWhatsAppLink, WhatsAppTemplates } from '../services/whatsappService';
import { X, Printer, Share2, Activity, CheckCircle2 } from 'lucide-react';

interface InvoiceModalProps {
  rental: Rental | null;
  isOpen: boolean;
  onClose: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ rental, isOpen, onClose }) => {
  if (!isOpen || !rental) return null;

  const handlePrint = () => {
    window.print();
  };

  const formattedStartDate = new Date(rental.startDate).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const formattedDueDate = new Date(rental.dueDate).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const waText = WhatsAppTemplates.invoice(
    rental.customer.name,
    rental.invoiceNumber,
    rental.totalAmount,
    formattedDueDate
  );

  const waLink = generateWhatsAppLink(rental.customer.phone, waText);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 my-8">
        {/* Controls */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 no-print">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Preview Invoice & Receipt</span>
          <div className="flex items-center gap-2">
            <a
              href={waLink}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-medium"
            >
              <Share2 className="w-3.5 h-3.5" /> WhatsApp Invoice
            </a>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-medium"
            >
              <Printer className="w-3.5 h-3.5" /> Cetak / PDF
            </button>
            <button onClick={onClose} className="p-1 text-slate-400 hover:bg-slate-100 rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Area */}
        <div id="printable-invoice" className="mt-6 text-slate-800">
          {/* Invoice Header */}
          <div className="flex justify-between items-start border-b border-slate-200 pb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center font-bold">
                <Activity className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-extrabold text-xl text-slate-900 tracking-tight">OxyRent Pro</h2>
                <p className="text-xs text-slate-500">Penyewaan & Isi Ulang Tabung Oksigen Medis</p>
                <p className="text-[11px] text-slate-400">Jl. Raya Pasar Minggu No. 45 • Telp: 021-79182345</p>
              </div>
            </div>
            <div className="text-right">
              <span className="inline-block px-2.5 py-1 rounded-md text-xs font-bold bg-sky-100 text-sky-800 border border-sky-200 mb-1">
                INVOICE SEWA
              </span>
              <p className="font-mono text-sm font-bold text-slate-900">#{rental.invoiceNumber}</p>
              <p className="text-xs text-slate-500">Tanggal: {formattedStartDate}</p>
            </div>
          </div>

          {/* Customer & Info Grid */}
          <div className="grid grid-cols-2 gap-6 my-6 text-xs">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
              <p className="text-slate-400 font-semibold uppercase text-[10px] tracking-wider mb-1">Penyewa / Pelanggan:</p>
              <p className="font-bold text-slate-900 text-sm">{rental.customer.name}</p>
              <p className="text-slate-600 mt-1">{rental.customer.address}</p>
              <p className="text-slate-600">No. HP WA: {rental.customer.phone}</p>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-right">
              <p className="text-slate-400 font-semibold uppercase text-[10px] tracking-wider mb-1">Status & Penyerahan:</p>
              <p className="font-semibold text-slate-800">Skema: {rental.rentalType} • Jatuh Tempo: {formattedDueDate}</p>
              <p className="font-bold text-sky-700 text-xs mt-0.5">
                Penyerahan: {rental.fulfillmentMethod === 'DIAMBIL_SENDIRI' ? 'Diambil Sendiri di Toko' : 'Dikirim Kurir'}
              </p>
              <div className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="w-3 h-3" /> Status: {rental.paymentStatus}
              </div>
            </div>

          </div>

          {/* Table Items */}
          <div className="border border-slate-200 rounded-xl overflow-hidden my-6">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-3">No. Seri Tabung</th>
                  <th className="p-3">Ukuran & Jenis</th>
                  <th className="p-3 text-right">Biaya Sewa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rental.rentalItems.map((item) => (
                  <tr key={item.id}>
                    <td className="p-3 font-mono font-bold text-slate-800">{item.cylinder.serialNumber}</td>
                    <td className="p-3">Tabung Oksigen {item.cylinder.size} ({item.cylinder.type})</td>
                    <td className="p-3 text-right font-semibold text-slate-900">{formatCurrency(item.rentalPrice)}</td>
                  </tr>
                ))}
                {rental.rentalAccessories && rental.rentalAccessories.map((acc: any) => (
                  <tr key={acc.id} className="bg-sky-50/50">
                    <td className="p-3 font-mono text-sky-800 font-bold">{acc.accessory.code}</td>
                    <td className="p-3 font-semibold text-sky-900">
                      {acc.accessory.name} ({acc.qty}x - {acc.isRented ? 'Sewa' : 'Beli Putus'})
                    </td>
                    <td className="p-3 text-right font-bold text-sky-900">{formatCurrency(acc.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Breakdown */}
          <div className="flex justify-end my-4 text-xs">
            <div className="w-64 space-y-1.5 border-t border-slate-200 pt-3">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal Sewa:</span>
                <span>Rp {rental.subtotal.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Deposit Tabung:</span>
                <span>Rp {rental.depositAmount.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Biaya Antar:</span>
                <span>Rp {rental.deliveryFee.toLocaleString('id-ID')}</span>
              </div>
              {rental.discount > 0 && (
                <div className="flex justify-between text-rose-600">
                  <span>Diskon:</span>
                  <span>- Rp {rental.discount.toLocaleString('id-ID')}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-extrabold text-slate-900 border-t border-slate-300 pt-2">
                <span>Total Bayar:</span>
                <span className="text-sky-700">Rp {rental.totalAmount.toLocaleString('id-ID')}</span>
              </div>
            </div>
          </div>

          {/* Terms Footer */}
          <div className="border-t border-dashed border-slate-200 pt-4 mt-6 text-[10px] text-slate-400 text-center">
            <p>• Tabung harus dikembalikan dalam kondisi bersih & utuh tepat pada tanggal jatuh tempo.</p>
            <p>• Keterlambatan dikenakan denda sesuai tarif harian resmi OxyRent Pro.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
