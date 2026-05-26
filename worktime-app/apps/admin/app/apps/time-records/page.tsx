'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { useApi } from '../../../hooks/useApi';
import { useAuth } from '../../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { ApiError } from '@worktime/api-client';
import type { WorkSession } from '@worktime/shared-types';

const STATUS_COLOR: Record<string, string> = {
  active: 'bg-emerald-100 text-emerald-700',
  completed: 'bg-gray-100 text-gray-700',
  corrected: 'bg-blue-100 text-blue-700',
  pending_review: 'bg-yellow-100 text-yellow-700',
};

export default function TimeRecordsPage() {
  const api = useApi();
  const { user, isLoading: authLoading, logout } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const [sessions, setSessions] = useState<WorkSession[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState(() => format(new Date(), 'yyyy-MM-01'));
  const [dateTo, setDateTo] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [page, setPage] = useState(1);
  const LIMIT = 20;

  const STATUS_LABEL: Record<string, string> = {
    active: t.statusActive,
    completed: t.statusCompleted,
    corrected: t.statusCorrected,
    pending_review: t.statusPendingReview,
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const locationId = user?.locationId ?? undefined;
      const res = await api.listSessions({
        ...(locationId ? { locationId } : {}),
        dateFrom,
        dateTo,
        page,
        limit: LIMIT,
      });
      setSessions(res.data as WorkSession[]);
      setTotal(res.total);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        logout();
        router.push('/login');
      }
    } finally {
      setLoading(false);
    }
  }, [api, user?.locationId, dateFrom, dateTo, page, logout, router]);

  useEffect(() => {
    if (!authLoading) load();
  }, [authLoading, load]);

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t.timeRecordsTitle}</h1>
        <button onClick={() => load()} disabled={loading}
          className="px-3 py-2 rounded-lg text-sm font-semibold text-gray-600 hover:bg-gray-100 border border-gray-200 disabled:opacity-40">
          {t.refresh}
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 mb-4 p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{t.filterFrom}</label>
          <input type="date" value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{t.filterTo}</label>
          <input type="date" value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {[t.colEmployee, t.colDate, t.colWorkTime, t.colBreakTime, t.colStatus, ''].map((h, i) => (
                <th key={i} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-12 text-center">
                <div className="inline-block w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              </td></tr>
            ) : sessions.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-12 text-center text-gray-400">
                {t.noSessions}
              </td></tr>
            ) : (
              sessions.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">{(s as any).employee?.fullName ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{format(new Date(s.date), 'dd.MM.yyyy')}</td>
                  <td className="px-4 py-3">
                    {s.totalWorkMinutes != null
                      ? `${Math.floor(s.totalWorkMinutes / 60)}h ${s.totalWorkMinutes % 60}m`
                      : <span className="text-gray-400">{t.ongoing}</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {s.totalBreakMinutes != null ? `${s.totalBreakMinutes}m` : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLOR[s.status] ?? 'bg-gray-100 text-gray-600'}`}>
                      {STATUS_LABEL[s.status] ?? s.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/apps/time-records/${s.id}`} className="text-blue-600 hover:text-blue-800 text-xs font-medium">
                      {t.details}
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {total > LIMIT && (
          <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between text-sm text-gray-600">
            <span>{total} {t.entriesTotal}</span>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs disabled:opacity-40 hover:bg-gray-50">{t.pagePrev}</button>
              <span className="text-xs text-gray-500">{t.pageLabel} {page} / {Math.ceil(total / LIMIT)}</span>
              <button onClick={() => setPage((p) => p + 1)} disabled={page >= Math.ceil(total / LIMIT)}
                className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs disabled:opacity-40 hover:bg-gray-50">{t.pageNext}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
