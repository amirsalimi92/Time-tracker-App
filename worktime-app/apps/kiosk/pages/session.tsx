import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import type { GetServerSideProps } from 'next';
import { createApiClient } from '@worktime/api-client';
import type { EmployeeState, EventType } from '@worktime/shared-types';

const LOCATION_ID = process.env.NEXT_PUBLIC_LOCATION_ID ?? '';

type SessionEvent = { eventType: string; eventTime: string };

type Action = {
  label: string;
  eventType: EventType;
  color: string;
  textColor: string;
  icon: React.ReactNode;
};

const PlayIcon = () => (
  <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
);
const PauseIcon = () => (
  <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
);
const StopIcon = () => (
  <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M6 6h12v12H6z"/></svg>
);

function getActions(state: EmployeeState, t: (k: string) => string): Action[] {
  if (state === 'not_started') return [
    { label: t('startWork'), eventType: 'clock_in', color: 'bg-emerald-600 hover:bg-emerald-700', textColor: 'text-white', icon: <PlayIcon /> },
  ];
  if (state === 'working') return [
    { label: t('startBreak'), eventType: 'break_start', color: 'bg-amber-500 hover:bg-amber-600', textColor: 'text-white', icon: <PauseIcon /> },
    { label: t('endWork'), eventType: 'clock_out', color: 'bg-red-500 hover:bg-red-600', textColor: 'text-white', icon: <StopIcon /> },
  ];
  if (state === 'on_break') return [
    { label: t('resumeWork'), eventType: 'break_end', color: 'bg-blue-600 hover:bg-blue-700', textColor: 'text-white', icon: <PlayIcon /> },
    { label: t('endWork'), eventType: 'clock_out', color: 'bg-red-500 hover:bg-red-600', textColor: 'text-white', icon: <StopIcon /> },
  ];
  return [];
}

const STATUS_BADGE: Record<EmployeeState, { label: (t: (k: string) => string) => string; cls: string }> = {
  not_started: { label: (t) => t('status_not_started'), cls: 'bg-gray-100 text-gray-600' },
  working:     { label: (t) => t('status_working'),     cls: 'bg-emerald-100 text-emerald-700' },
  on_break:    { label: (t) => t('status_on_break'),    cls: 'bg-amber-100 text-amber-700' },
};

function computeShiftStats(events: SessionEvent[], now: Date) {
  let workMs = 0, breakMs = 0;
  let lastClockIn: Date | null = null;
  let lastBreakStart: Date | null = null;

  for (const e of events) {
    const t = new Date(e.eventTime);
    if (e.eventType === 'clock_in') {
      lastClockIn = t;
    } else if (e.eventType === 'break_start' && lastClockIn) {
      workMs += t.getTime() - lastClockIn.getTime();
      lastBreakStart = t;
      lastClockIn = null;
    } else if (e.eventType === 'break_end' && lastBreakStart) {
      breakMs += t.getTime() - lastBreakStart.getTime();
      lastClockIn = t;
      lastBreakStart = null;
    } else if (e.eventType === 'clock_out' && lastClockIn) {
      workMs += t.getTime() - lastClockIn.getTime();
      lastClockIn = null;
    }
  }

  if (lastClockIn) workMs += now.getTime() - lastClockIn.getTime();
  if (lastBreakStart) breakMs += now.getTime() - lastBreakStart.getTime();

  return { workSecs: Math.floor(workMs / 1000), breakSecs: Math.floor(breakMs / 1000) };
}

function fmtSecs(secs: number) {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) return `${h}h ${m.toString().padStart(2, '0')}m`;
  if (m > 0) return `${m}m ${s.toString().padStart(2, '0')}s`;
  return `${s}s`;
}

function fmtMins(mins: number) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0) return `${h}h ${m.toString().padStart(2, '0')}m`;
  return `${m}m`;
}

export default function SessionPage() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const { employeeId, name, state: initialState } = router.query as Record<string, string>;

  const [state, setState] = useState<EmployeeState>((initialState as EmployeeState) ?? 'not_started');
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [now, setNow] = useState<Date | null>(null);

  const [sessionEvents, setSessionEvents] = useState<SessionEvent[]>([]);
  const [monthWorkMinutes, setMonthWorkMinutes] = useState(0);
  const [finalStats, setFinalStats] = useState<{ workSecs: number; breakSecs: number } | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('kiosk_session_events');
      const mon = sessionStorage.getItem('kiosk_month_work');
      if (raw) setSessionEvents(JSON.parse(raw));
      if (mon) setMonthWorkMinutes(Number(mon));
    } catch {}
  }, []);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const timeStr = now ? now.toLocaleTimeString(router.locale ?? 'de', { hour: '2-digit', minute: '2-digit' }) : '--:--';
  const dateStr = now ? now.toLocaleDateString(router.locale ?? 'de', {
    weekday: 'long', day: 'numeric', month: 'long',
  }) : '';

  const shiftStats = now ? computeShiftStats(sessionEvents, now) : { workSecs: 0, breakSecs: 0 };
  const hasShiftData = sessionEvents.length > 0;

  const handleAction = async (eventType: EventType) => {
    setLoading(eventType);
    setError('');
    try {
      const api = createApiClient();
      const recorded = await api.recordEvent({ employeeId, locationId: LOCATION_ID, eventType });

      const newEvent: SessionEvent = { eventType: recorded.eventType, eventTime: recorded.eventTime };
      const updatedEvents = [...sessionEvents, newEvent];
      setSessionEvents(updatedEvents);
      sessionStorage.setItem('kiosk_session_events', JSON.stringify(updatedEvents));

      const next: Record<EventType, EmployeeState> = {
        clock_in: 'working', break_start: 'on_break',
        break_end: 'working', clock_out: 'not_started',
      };
      setState(next[eventType]);

      if (eventType === 'clock_out') {
        const fs = computeShiftStats(updatedEvents, new Date());
        setFinalStats(fs);
        setDone(true);
        sessionStorage.removeItem('kiosk_session_events');
        sessionStorage.removeItem('kiosk_month_work');
        setTimeout(() => router.push('/'), 5000);
      }
    } catch {
      setError(t('error_network'));
    } finally {
      setLoading(null);
    }
  };

  const badge = STATUS_BADGE[state];
  const actions = getActions(state, t);
  const initials = name?.split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase() ?? '?';

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">

      {/* Top bar */}
      <div className="bg-white border-b border-gray-200 px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-blue-600 rounded-md flex items-center justify-center">
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth="2.5">
              <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2" strokeLinecap="round"/>
            </svg>
          </div>
          <span className="font-semibold text-gray-800 text-sm">WorkTime</span>
        </div>

        <span className="text-sm font-semibold text-gray-700 tabular-nums">{timeStr}</span>

        <button
          onClick={() => router.push('/')}
          disabled={loading !== null || done}
          className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1.5 disabled:opacity-30"
        >
          <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M5 12l7-7M5 12l7 7" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          {t('back')}
        </button>
      </div>

      {/* Center */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-lg">

          {done ? (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 text-center">
              <div className="text-5xl mb-4">👋</div>
              <h2 className="text-2xl font-black text-gray-900 mb-1">Auf Wiedersehen!</h2>
              <p className="text-gray-500 text-sm mb-6">Ihre Arbeitszeit wurde gespeichert.</p>
              {finalStats && (
                <div className="grid grid-cols-2 gap-3 mb-6">
                  <div className="bg-emerald-50 rounded-xl p-4">
                    <p className="text-xs text-emerald-600 font-medium mb-1">{t('statsShiftWork')}</p>
                    <p className="text-2xl font-black text-emerald-700 tabular-nums">{fmtSecs(finalStats.workSecs)}</p>
                  </div>
                  <div className="bg-amber-50 rounded-xl p-4">
                    <p className="text-xs text-amber-600 font-medium mb-1">{t('statsBreak')}</p>
                    <p className="text-2xl font-black text-amber-700 tabular-nums">{fmtSecs(finalStats.breakSecs)}</p>
                  </div>
                </div>
              )}
              <p className="text-gray-400 text-xs">Sie werden weitergeleitet…</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">

              {/* Employee header */}
              <div className="px-8 py-6 border-b border-gray-100 flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                  {initials}
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-bold text-gray-900 truncate">{name}</h2>
                  <span className={`inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge.cls}`}>
                    {badge.label(t)}
                  </span>
                </div>
                {hasShiftData && state !== 'not_started' && (
                  <div className="text-right flex-shrink-0">
                    <div className="text-xs text-gray-400 mb-0.5">{t('statsShiftWork')}</div>
                    <div className="text-xl font-black text-gray-900 tabular-nums">{fmtSecs(shiftStats.workSecs)}</div>
                  </div>
                )}
              </div>

              {/* Stats bar */}
              {(hasShiftData || monthWorkMinutes > 0) && (
                <div className="px-8 py-4 border-b border-gray-100 grid grid-cols-3 gap-3">
                  <div className="bg-emerald-50 rounded-xl p-3 text-center">
                    <p className="text-xs text-emerald-600 font-medium mb-1">{t('statsShiftWork')}</p>
                    <p className="text-base font-black text-emerald-700 tabular-nums">
                      {hasShiftData ? fmtSecs(shiftStats.workSecs) : '—'}
                    </p>
                  </div>
                  <div className="bg-amber-50 rounded-xl p-3 text-center">
                    <p className="text-xs text-amber-600 font-medium mb-1">{t('statsBreak')}</p>
                    <p className="text-base font-black text-amber-700 tabular-nums">
                      {hasShiftData ? fmtSecs(shiftStats.breakSecs) : '—'}
                    </p>
                  </div>
                  <div className="bg-blue-50 rounded-xl p-3 text-center">
                    <p className="text-xs text-blue-600 font-medium mb-1">{t('statsMonth')}</p>
                    <p className="text-base font-black text-blue-700 tabular-nums">
                      {fmtMins(monthWorkMinutes)}
                    </p>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="px-8 py-6">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">Aktion auswählen</p>
                <div className="space-y-2.5">
                  {actions.map((action) => (
                    <button
                      key={action.eventType}
                      onClick={() => handleAction(action.eventType)}
                      disabled={loading !== null}
                      className={`w-full flex items-center gap-3 px-5 py-4 rounded-xl
                        font-semibold text-sm transition-colors ${action.color} ${action.textColor}
                        disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      {loading === action.eventType ? (
                        <span className="w-4 h-4 border-2 border-white/60 border-t-white rounded-full animate-spin" />
                      ) : action.icon}
                      {action.label}
                    </button>
                  ))}
                </div>

                {error && (
                  <p className="text-red-500 text-sm text-center mt-4 flex items-center justify-center gap-1.5">
                    <svg width="14" height="14" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd"/>
                    </svg>
                    {error}
                  </p>
                )}
              </div>

            </div>
          )}

          <p className="text-center text-gray-400 text-xs mt-5 capitalize">{dateStr}</p>
        </div>
      </div>
    </div>
  );
}

export const getServerSideProps: GetServerSideProps = async ({ locale }) => ({
  props: {
    ...(await serverSideTranslations(locale ?? 'de', ['common'])),
  },
});
