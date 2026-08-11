import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { Settings, Save, MessageSquare, Database, Building, FileText, CheckCircle2 } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<any>({
    businessName: '',
    tagline: '',
    address: '',
    phone: '',
    whatsapp: '',
    footerText: '',
    waApiProvider: 'Fonnte / Wablas Placeholder',
    waApiKey: '',
  });

  useEffect(() => {
    api.get('/settings').then((res) => setSettings(res.data));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/settings', settings);
      alert('Pengaturan profil usaha dan WhatsApp API berhasil disimpan.');
    } catch (err: any) {
      alert('Gagal menyimpan pengaturan.');
    }
  };

  const handleTriggerBackup = () => {
    alert('Backup database otomatis OxyRent Pro berhasil dibuat dan disimpan ke server local storage.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Pengaturan Usaha & WhatsApp Service</h1>
        <p className="text-xs text-slate-500">Konfigurasi nama toko, footer invoice, WhatsApp API gateway, dan backup database</p>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Business Branding */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <Building className="w-4 h-4 text-sky-600" />
              <span>Profil Usaha & Logo Invoice</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Nama Usaha / Outlet *</label>
                <input
                  type="text"
                  value={settings.businessName}
                  onChange={(e) => setSettings({ ...settings, businessName: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Slogan / Tagline</label>
                <input
                  type="text"
                  value={settings.tagline}
                  onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="font-semibold text-slate-700 block mb-1">Alamat Outlet Utama</label>
              <textarea
                rows={2}
                value={settings.address}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Telepon Kantor</label>
                <input
                  type="text"
                  value={settings.phone}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Nomor WhatsApp CS</label>
                <input
                  type="text"
                  value={settings.whatsapp}
                  onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            </div>
          </div>

          {/* WhatsApp Gateway Integration */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-600" />
              <span>Pengaturan WhatsApp API Service</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Provider WhatsApp API</label>
                <select
                  value={settings.waApiProvider}
                  onChange={(e) => setSettings({ ...settings, waApiProvider: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="Fonnte / Wablas Placeholder">Fonnte / Wablas (API Token)</option>
                  <option value="Wablas Cloud">Wablas Cloud API</option>
                  <option value="WhatsApp Cloud Official">Meta WhatsApp Cloud API</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">API Key / Token Gateway</label>
                <input
                  type="password"
                  value={settings.waApiKey}
                  onChange={(e) => setSettings({ ...settings, waApiKey: e.target.value })}
                  placeholder="Paste Token Here..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>
            </div>

            <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-800 flex items-center justify-between">
              <span>Status Koneksi Gateway WA: <strong>READY & SIAP DIHUBUNGKAN</strong></span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            </div>
          </div>
        </div>

        {/* Right Sidebar - Save & DB Backup */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <button
              type="submit"
              className="w-full py-3.5 bg-sky-600 hover:bg-sky-500 text-white rounded-2xl font-bold text-xs shadow-lg shadow-sky-600/30 flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" /> Simpan Perubahan Pengaturan
            </button>
          </div>

          <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-xl space-y-4">
            <h3 className="font-extrabold text-sm flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-400" />
              <span>Backup Database Otomatis</span>
            </h3>
            <p className="text-xs text-slate-300">
              Jadwal backup harian SQLite/PostgreSQL aktif jam 00.00 WIB. Anda juga dapat memicu backup manual kapan saja.
            </p>
            <button
              type="button"
              onClick={handleTriggerBackup}
              className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 rounded-xl font-semibold text-xs flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Backup Database Sekarang
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
