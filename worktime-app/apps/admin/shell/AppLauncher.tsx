'use client';
import Link from 'next/link';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getVisibleApps } from './MiniAppRegistry';
import {
  LayoutDashboard, Clock, Ticket, BarChart3, Users, Settings,
  FileText, Bell, MapPin, Upload, type LucideIcon,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  LayoutDashboard, Clock, Ticket, BarChart3, Users, Settings,
  FileText, Bell, MapPin, Upload,
};

const APP_COLORS: Record<string, string> = {
  dashboard: 'bg-blue-50 text-blue-600 border-blue-100',
  'time-records': 'bg-green-50 text-green-600 border-green-100',
  ticketing: 'bg-orange-50 text-orange-600 border-orange-100',
  reports: 'bg-purple-50 text-purple-600 border-purple-100',
  employees: 'bg-teal-50 text-teal-600 border-teal-100',
  settings: 'bg-gray-50 text-gray-600 border-gray-100',
  'audit-log': 'bg-slate-50 text-slate-600 border-slate-100',
  notifications: 'bg-yellow-50 text-yellow-600 border-yellow-100',
  locations: 'bg-rose-50 text-rose-600 border-rose-100',
  import: 'bg-indigo-50 text-indigo-600 border-indigo-100',
};

const COMING_SOON: Record<string, string> = {
  de: 'Demnächst',
  en: 'Coming Soon',
};

export function AppLauncher() {
  const { user } = useAuth();
  const { lang } = useLanguage();
  if (!user) return null;

  const apps = getVisibleApps(user.role);
  const [enabled, disabled] = [apps.filter((a) => a.enabled), apps.filter((a) => !a.enabled)];

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">Apps</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 mb-8">
        {enabled.map((app) => {
          const Icon = ICON_MAP[app.icon] ?? LayoutDashboard;
          const color = APP_COLORS[app.id] ?? 'bg-gray-50 text-gray-600 border-gray-100';
          return (
            <Link
              key={app.id}
              href={app.route}
              className={`flex flex-col items-center gap-2 p-4 rounded-2xl border hover:shadow-md transition-all ${color}`}
            >
              <Icon size={28} />
              <span className="text-xs font-semibold text-center leading-tight">{app.name[lang] ?? app.name.de}</span>
            </Link>
          );
        })}
      </div>

      {disabled.length > 0 && (
        <>
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">
            {COMING_SOON[lang] ?? COMING_SOON.de}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {disabled.map((app) => {
              const Icon = ICON_MAP[app.icon] ?? LayoutDashboard;
              return (
                <div
                  key={app.id}
                  className="flex flex-col items-center gap-2 p-4 rounded-2xl border bg-gray-50 border-gray-100 opacity-40 cursor-not-allowed"
                >
                  <Icon size={28} className="text-gray-400" />
                  <span className="text-xs font-semibold text-gray-400 text-center leading-tight">{app.name[lang] ?? app.name.de}</span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
