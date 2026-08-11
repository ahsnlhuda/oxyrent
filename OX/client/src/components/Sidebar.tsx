import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  Cylinder,
  Tags,
  GitBranch,
  UserCog,
  PlusCircle,
  FileSpreadsheet,
  RotateCcw,
  RefreshCw,
  CreditCard,
  ShoppingBag,
  Truck,

  Boxes,
  BarChart4,
  Bell,
  Settings,
  Shield,
  Activity,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, setIsOpen }) => {
  const { user, hasRole } = useAuth();

  const menuSections = [
    {
      title: 'UTAMA',
      items: [
        { label: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['SUPER_ADMIN', 'OWNER', 'ADMIN', 'KURIR'] },
      ],
    },
    {
      title: 'MASTER DATA',
      items: [
        { label: 'Pelanggan', path: '/master/customers', icon: Users, roles: ['SUPER_ADMIN', 'OWNER', 'ADMIN'] },
        { label: 'Tabung Oksigen', path: '/master/cylinders', icon: Cylinder, roles: ['SUPER_ADMIN', 'OWNER', 'ADMIN'] },
        { label: 'Alat Pendamping', path: '/master/accessories', icon: Boxes, roles: ['SUPER_ADMIN', 'OWNER', 'ADMIN'] },
        { label: 'Daftar Harga', path: '/master/price-lists', icon: Tags, roles: ['SUPER_ADMIN', 'OWNER', 'ADMIN'] },
        { label: 'Cabang Usaha', path: '/master/branches', icon: GitBranch, roles: ['SUPER_ADMIN'] },
        { label: 'User & Role', path: '/master/users', icon: UserCog, roles: ['SUPER_ADMIN'] },
      ],
    },

    {
      title: 'TRANSAKSI',
      items: [
        { label: 'Sewa Baru', path: '/transaksi/sewa-baru', icon: PlusCircle, roles: ['SUPER_ADMIN', 'OWNER', 'ADMIN'] },
        { label: 'Daftar Sewa Aktif', path: '/transaksi/sewa-list', icon: FileSpreadsheet, roles: ['SUPER_ADMIN', 'OWNER', 'ADMIN'] },
        { label: 'Jual & Beli Tabung', path: '/transaksi/jual-beli-tabung', icon: ShoppingBag, roles: ['SUPER_ADMIN', 'OWNER', 'ADMIN'] },
        { label: 'Pengembalian Tabung', path: '/transaksi/pengembalian', icon: RotateCcw, roles: ['SUPER_ADMIN', 'OWNER', 'ADMIN'] },
        { label: 'Isi Ulang Oksigen', path: '/transaksi/isi-ulang', icon: RefreshCw, roles: ['SUPER_ADMIN', 'OWNER', 'ADMIN'] },
        { label: 'Pembayaran & Kas', path: '/transaksi/pembayaran', icon: CreditCard, roles: ['SUPER_ADMIN', 'OWNER', 'ADMIN'] },
      ],
    },

    {
      title: 'PENGIRIMAN',
      items: [
        { label: 'Antar & Jemput', path: '/pengiriman', icon: Truck, roles: ['SUPER_ADMIN', 'OWNER', 'ADMIN', 'KURIR'] },
      ],
    },
    {
      title: 'LAPORAN & MONITORING',
      items: [
        { label: 'Laporan Usaha', path: '/laporan', icon: BarChart4, roles: ['SUPER_ADMIN', 'OWNER', 'ADMIN'] },
        { label: 'Jatuh Tempo & Alert', path: '/reminder', icon: Bell, roles: ['SUPER_ADMIN', 'OWNER', 'ADMIN', 'KURIR'] },
      ],
    },
    {
      title: 'SISTEM',
      items: [
        { label: 'Pengaturan Usaha', path: '/pengaturan', icon: Settings, roles: ['SUPER_ADMIN', 'OWNER'] },
      ],
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 lg:hidden"
        />
      )}

      <aside
        className={`fixed top-0 left-0 bottom-0 z-50 w-64 bg-slate-900 text-slate-300 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800 bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-500 to-emerald-400 flex items-center justify-center text-white shadow-lg shadow-sky-500/30">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-extrabold text-lg tracking-tight text-white flex items-center gap-1">
                OxyRent <span className="text-xs px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">PRO</span>
              </h1>
              <p className="text-[10px] text-slate-400">Oxygen Rental & Refill</p>
            </div>
          </div>
        </div>

        {/* User Info Badge */}
        <div className="p-4 mx-3 my-3 rounded-xl bg-slate-800/60 border border-slate-700/50 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-sky-500/20 text-sky-400 border border-sky-500/30 flex items-center justify-center font-bold text-sm">
            {user?.name?.charAt(0) || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-white truncate">{user?.name}</p>
            <div className="flex items-center gap-1 text-[11px] text-slate-400">
              <Shield className="w-3 h-3 text-emerald-400" />
              <span className="truncate">{user?.role}</span>
            </div>
          </div>
        </div>

        {/* Navigation Section */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-6">
          {menuSections.map((section, idx) => {
            const validItems = section.items.filter((item) => hasRole(item.roles as any));
            if (validItems.length === 0) return null;

            return (
              <div key={idx} className="space-y-1">
                <p className="px-3 text-[10px] font-bold text-slate-500 tracking-wider uppercase">
                  {section.title}
                </p>
                {validItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setIsOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all group ${
                          isActive
                            ? 'bg-sky-600 text-white font-semibold shadow-md shadow-sky-600/30'
                            : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                        }`
                      }
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4 transition-transform group-hover:scale-110" />
                        <span>{item.label}</span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </NavLink>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/40 text-[11px] text-slate-500 text-center flex items-center justify-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>OxyRent Pro v1.0 • Medis & Industri</span>
        </div>
      </aside>
    </>
  );
};
