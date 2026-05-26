'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { format, parseISO } from 'date-fns';
import { useApi } from '../../../../hooks/useApi';
import { useAuth } from '../../../../context/AuthContext';
import { useLanguage } from '../../../../context/LanguageContext';
import type { WorkSession, TimeEvent } from '@worktime/shared-types';

const STATUS_COLOR: Record<string, string> = {
  active: 'bg-emerald-100 text-emerald-700',
  completed: 'bg-gray-100 text-gray-700',
  corrected: 'bg-blue-100 text-blue-700',
  pending_review: 'bg-yellow-100 text-yellow-700',
};

export default function SessionDetailPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const api = useApi();
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useLanguage();
  const [session, setSession] = useState<WorkSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTime, setEditTime] = useState('');
  const [editDate, setEditDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const canEdit = user?.role === 'manager' || user?.role === 'super_admin';
  const isEditable = session && session.status !== 'active';

  const EVENT_LABEL: Record<string, string> = {
    clock_in: t.eventClockIn,
    break_start: t.eventBreakStart,
    break_end: t.eventBreakEnd,
    clock_out: t.eventClockOut,
  };

  const STATUS_LABEL: Record<string, string> = {
    active: t.statusActive,
    completed: t.statusCompleted,
    corrected: t.statusCorrected,
    pending_review: t.statusPendingReview,
  };

  const reload = () => {
    api.getSession(sessionId).then((s) => { setSession(s); setLoading(false); }).catch(() => setLoading(false));
  };

  useEffect(() => { reload(); }, [sessionId]);

  const startEdit = (e: TimeEvent) => {
    setEditingId(e.id);
    setEditDate(format(parseISO(e.eventTime), 'yyyy-MM-dd'));
    setEditTime(format(parseISO(e.eventTime), 'HH:mm'));
    setError('');
  };

  const cancelEdit = () => { setEditingId(null); setError(''); };

  const saveEdit = async (e: TimeEvent) => {
    if (!editTime || !editDate) return;
    setSaving(true);
    setError('');
    try {
      const newEventTime = new Date(`${editDate}T${editTime}:00`).toISOString();
      await api.updateEventTime(e.id, { eventTime: newEventTime });
      setEditingId(null);
      reload();
    } catch (err: any) {
      setError(err.message ?? t.noData);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-6 text-gray-400">{t.loading}</div>;
  if (!session) return <div className="p-6 text-red-500">{t.sessionNotFound}</div>;

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <button onClick={() => router.back()} className="text-sm text-blue-600 hover:underline mb-4 block">{t.back}</button>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">{(session as any).employee?.fullName}</h1>
          <p className="text-gray-500 text-sm mt-0.5">{format(parseISO(session.date), 'dd.MM.yyyy')}</p>
        </div>
        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_COLOR[session.status] ?? 'bg-gray-100 text-gray-700'}`}>
          {STATUS_LABEL[session.status] ?? session.status}
        </span>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">⚠ {error}</div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100 mb-4">
        {(session.timeEvents ?? []).map((e) => (
          <div key={e.id} className="flex items-center justify-between px-5 py-4 gap-4">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-medium text-sm">{EVENT_LABEL[e.eventType] ?? e.eventType}</span>
              {e.isManual && (
                <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">{t.manualBadge}</span>
              )}
            </div>

            {editingId === e.id ? (
              <div className="flex items-center gap-2 flex-wrap justify-end">
                <input
                  type="date"
                  value={editDate}
                  onChange={(ev) => setEditDate(ev.target.value)}
                  className="border border-blue-400 rounded-lg px-2 py-1 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="time"
                  value={editTime}
                  onChange={(ev) => setEditTime(ev.target.value)}
                  className="border border-blue-400 rounded-lg px-2 py-1 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button onClick={() => saveEdit(e)} disabled={saving}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 disabled:opacity-50">
                  {saving ? '…' : t.save}
                </button>
                <button onClick={cancelEdit} disabled={saving}
                  className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-200 disabled:opacity-50">
                  {t.cancel}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <span className="text-gray-700 text-sm font-mono">{format(parseISO(e.eventTime), 'dd.MM.yyyy HH:mm')}</span>
                {canEdit && isEditable && (
                  <button onClick={() => startEdit(e)}
                    className="text-gray-400 hover:text-blue-600 transition-colors"
                    title={t.editHint}>
                    <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {(session.totalWorkMinutes !== null && session.totalWorkMinutes !== undefined) && (
        <div className="bg-gray-50 rounded-2xl border border-gray-200 p-5 flex gap-8">
          <div>
            <p className="text-xs text-gray-500 mb-1">{t.workTimeLabel}</p>
            <p className="text-xl font-bold">
              {Math.floor(session.totalWorkMinutes / 60)}h {session.totalWorkMinutes % 60}m
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">{t.breakTimeLabel}</p>
            <p className="text-xl font-bold">{session.totalBreakMinutes ?? 0} {t.minutes}</p>
          </div>
        </div>
      )}

      {canEdit && isEditable && (
        <p className="text-xs text-gray-400 mt-4 text-center">{t.editHint}</p>
      )}
    </div>
  );
}
