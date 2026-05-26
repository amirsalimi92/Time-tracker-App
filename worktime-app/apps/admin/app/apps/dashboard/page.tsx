'use client';
import { useEffect, useState } from 'react';
import { useApi } from '../../../hooks/useApi';
import { useAuth } from '../../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { format } from 'date-fns';

interface DashboardStats {
  activeEmployees: number;
  totalWorkMinutesToday: number;
  completedSessionsToday: number;
}

export default function DashboardPage() {
  const api = useApi();
  const { user } = useAuth();
  const { t } = useLanguage();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const today = format(new Date(), 'yyyy-MM-dd');

  useEffect(() => {
    async function load() {
      if (!user?.locationId) return;
      try {
        const sessions = await api.listSessions({
          locationId: user.locationId ?? undefined,
          dateFrom: today,
          dateTo: today,
          limit: 100,
        });
        const active = sessions.data.filter((s) => s.status === 'active').length;
        const completed = sessions.data.filter((s) => s.status === 'completed' || s.status === 'corrected');
        const totalWork = completed.reduce((sum, s) => sum + (s.totalWorkMinutes ?? 0), 0);
        setStats({ activeEmployees: active, totalWorkMinutesToday: totalWork, completedSessionsToday: completed.length });
      } catch {}
      setLoading(false);
    }
    load();
  }, [api, user, today]);

  const StatCard = ({ label, value, unit }: { label: string; value: number | string; unit?: string }) => (
    <div className="bg-white rounded-2xl border border-gray-200 p-6">
      <p className="text-sm text-gray-500 font-medium">{label}</p>
      <p className="text-3xl font-black text-gray-900 mt-1">
        {value}
        {unit && <span className="text-lg font-medium text-gray-400 ml-1">{unit}</span>}
      </p>
    </div>
  );

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">{t.dashboardTitle}</h1>
      <p className="text-sm text-gray-500 mb-6">{format(new Date(), 'EEEE, dd. MMMM yyyy')}</p>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-200 p-6 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-2/3 mb-3" />
              <div className="h-9 bg-gray-200 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : stats ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard label={t.statActiveEmployees} value={stats.activeEmployees} />
          <StatCard label={t.statCompletedShiftsToday} value={stats.completedSessionsToday} />
          <StatCard
            label={t.statTotalWorkTimeToday}
            value={(stats.totalWorkMinutesToday / 60).toFixed(1)}
            unit={t.hours}
          />
        </div>
      ) : (
        <p className="text-gray-500 text-sm">{t.noLocationAssigned}</p>
      )}
    </div>
  );
}
