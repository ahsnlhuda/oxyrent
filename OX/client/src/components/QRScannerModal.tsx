import React, { useState } from 'react';
import { QrCode, X, Search, Camera } from 'lucide-react';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCylinderSerial: (serial: string) => void;
}

export const QRScannerModal: React.FC<QRScannerModalProps> = ({ isOpen, onClose, onSelectCylinderSerial }) => {
  const [manualSerial, setManualSerial] = useState('');

  if (!isOpen) return null;

  const sampleSerials = [
    'OXY-MED-1M3-001',
    'OXY-MED-1M3-002',
    'OXY-MED-1.5M3-001',
    'OXY-MED-2M3-001',
    'OXY-MED-6M3-001',
    'OXY-IND-6M3-101',
  ];

  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualSerial.trim()) {
      onSelectCylinderSerial(manualSerial.trim());
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2 text-sky-600 font-bold text-base">
            <QrCode className="w-5 h-5" />
            <span>Scan QR / Barcode Tabung</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Camera Simulator */}
        <div className="my-5 aspect-video bg-slate-950 rounded-xl flex flex-col items-center justify-center text-slate-400 relative overflow-hidden border border-slate-800">
          <div className="w-36 h-36 border-2 border-emerald-400/80 rounded-xl flex items-center justify-center relative animate-pulse">
            <div className="w-full h-0.5 bg-emerald-400 shadow-lg shadow-emerald-400/50 absolute top-1/2 -translate-y-1/2" />
          </div>
          <p className="text-xs text-slate-300 mt-3 flex items-center gap-1.5 font-medium">
            <Camera className="w-4 h-4 text-emerald-400" /> Arahkan kamera ke QR Code Tabung
          </p>
        </div>

        {/* Manual Input */}
        <form onSubmit={handleScanSubmit} className="space-y-3">
          <label className="text-xs font-semibold text-slate-700 block">Atau Ketik / Paste Kode Barcode:</label>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Contoh: OXY-MED-1M3-001"
              value={manualSerial}
              onChange={(e) => setManualSerial(e.target.value)}
              className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-semibold"
            >
              Pilih
            </button>
          </div>
        </form>

        {/* Quick Sample Chips */}
        <div className="mt-4 pt-3 border-t border-slate-100">
          <p className="text-[11px] text-slate-500 font-medium mb-2">Simulasi Klik Tabung Contoh:</p>
          <div className="flex flex-wrap gap-1.5">
            {sampleSerials.map((s) => (
              <button
                key={s}
                onClick={() => {
                  onSelectCylinderSerial(s);
                  onClose();
                }}
                className="px-2.5 py-1 bg-slate-100 hover:bg-sky-50 hover:text-sky-700 text-slate-700 rounded-md text-[11px] font-mono border border-slate-200"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
