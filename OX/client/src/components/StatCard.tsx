import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  color: 'blue' | 'emerald' | 'amber' | 'rose' | 'indigo' | 'purple';
  trend?: string;
}

const colorMap = {
  blue: { bg: 'bg-sky-50 border-sky-100', text: 'text-sky-600', iconBg: 'bg-sky-500/10 text-sky-600' },
  emerald: { bg: 'bg-emerald-50 border-emerald-100', text: 'text-emerald-600', iconBg: 'bg-emerald-500/10 text-emerald-600' },
  amber: { bg: 'bg-amber-50 border-amber-100', text: 'text-amber-600', iconBg: 'bg-amber-500/10 text-amber-600' },
  rose: { bg: 'bg-rose-50 border-rose-100', text: 'text-rose-600', iconBg: 'bg-rose-500/10 text-rose-600' },
  indigo: { bg: 'bg-indigo-50 border-indigo-100', text: 'text-indigo-600', iconBg: 'bg-indigo-500/10 text-indigo-600' },
  purple: { bg: 'bg-purple-50 border-purple-100', text: 'text-purple-600', iconBg: 'bg-purple-500/10 text-purple-600' },
};

export const StatCard: React.FC<StatCardProps> = ({ title, value, subtitle, icon: Icon, color, trend }) => {
  const styles = colorMap[color];

  return (
    <div className={`p-5 rounded-2xl border ${styles.bg} shadow-xs hover:shadow-md transition-shadow relative overflow-hidden`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-1">{value}</h3>
          {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${styles.iconBg}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
      {trend && (
        <div className="mt-3 text-[11px] font-medium text-slate-600 flex items-center gap-1">
          <span className="text-emerald-600 font-bold">{trend}</span> vs bulan lalu
        </div>
      )}
    </div>
  );
};
