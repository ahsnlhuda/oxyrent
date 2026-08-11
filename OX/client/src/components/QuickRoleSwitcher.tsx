import React from 'react';
import { useAuth } from '../context/AuthContext';
import { RoleName } from '../types';
import { ShieldCheck, UserCheck, Truck, BarChart3 } from 'lucide-react';

export const QuickRoleSwitcher: React.FC = () => {
  const { user, quickSwitchRole } = useAuth();

  const roles: { name: RoleName; label: string; icon: any; color: string }[] = [
    { name: 'SUPER_ADMIN', label: 'Super Admin', icon: ShieldCheck, color: 'bg-purple-100 text-purple-700 hover:bg-purple-200' },
    { name: 'OWNER', label: 'Owner', icon: BarChart3, color: 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200' },
    { name: 'ADMIN', label: 'Admin Ops', icon: UserCheck, color: 'bg-blue-100 text-blue-700 hover:bg-blue-200' },
    { name: 'KURIR', label: 'Kurir', icon: Truck, color: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' },
  ];

  return (
    <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
      <span className="text-slate-500 font-medium px-2 hidden sm:inline">Role Demo:</span>
      {roles.map((r) => {
        const Icon = r.icon;
        const isActive = user?.role === r.name;
        return (
          <button
            key={r.name}
            onClick={() => quickSwitchRole(r.name)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition-all ${
              isActive
                ? 'bg-slate-900 text-white shadow-sm ring-1 ring-slate-700'
                : `${r.color}`
            }`}
            title={`Switch to ${r.label}`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{r.label}</span>
          </button>
        );
      })}
    </div>
  );
};
