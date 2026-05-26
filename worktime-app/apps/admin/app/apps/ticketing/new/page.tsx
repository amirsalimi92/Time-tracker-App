'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { format, parseISO } from 'date-fns';
import { useApi } from '../../../../hooks/useApi';
import { useAuth } from '../../../../context/AuthContext';
import { useLanguage } from '../../../../context/LanguageContext';
import type { Employee, WorkSession, TimeEvent } from '@worktime/shared-types';

type TicketAction = 'create' | 'update' | 'delete';
type UpdateField = 'start' | 'end' | 'both';

function calcDuration(
  events: TimeEvent[],
  overrides: { id: string; date: string; time: string }[],
): { workMinutes: number; breakMinutes: number } {
  const evts = events
    .map((e) => {
      const o = overrides.find((x) => x.id === e.id);
      return { ...e, eventTime: o ? `${o.date}T${o.time}:00` : e.eventTime };
    })
    .sort((a, b) => new Date(a.eventTime).getTime() - new Date(b.eventTime).getTime());

  let workMs = 0, breakMs = 0;
  let lastIn: Date | null = null;
  let lastBreak: Date | null = null;

  for (const e of evts) {
    const t = new Date(e.eventTime);
    if (e.eventType === 'clock_in') {
      lastIn = t;
    } else if (e.eventType === 'break_start' && lastIn) {
      workMs += t.getTime() - lastIn.getTime();
      lastBreak = t;
      lastIn = null;
    } else if (e.eventType === 'break_end' && lastBreak) {
      breakMs += t.getTime() - lastBreak.getTime();
      lastIn = t;
      lastBreak = null;
    } else if (e.eventType === 'clock_out' && lastIn) {
      workMs += t.getTime() - lastIn.getTime();
      lastIn = null;
    }
  }

  return {
    workMinutes: Math.max(0, Math.round(workMs / 60000)),
    breakMinutes: Math.max(0, Math.round(breakMs / 60000)),
  };
}

function fmtDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
}

export default function NewTicketPage() {
  const api = useApi();
  const router = useRouter();
  const { t } = useLanguage();

  const { isLoading: authLoading } = useAuth();
  const [step, setStep] = useState<1 | 2>(1);

  // Step 1
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [employeesError, setEmployeesError] = useState(false);
  const [employeeId, setEmployeeId] = useState('');
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [action, setAction] = useState<TicketAction>('update');
  const employeeRef = useRef<HTMLDivElement>(null);

  // Common Step 2
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Create fields
  const [createDate, setCreateDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [clockInTime, setClockInTime] = useState('08:00');
  const [clockOutTime, setClockOutTime] = useState('17:00');

  // Update / Delete fields
  const [sessionDate, setSessionDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [sessions, setSessions] = useState<WorkSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [selectedSession, setSelectedSession] = useState<WorkSession | null>(null);
  const [loadingSession, setLoadingSession] = useState(false);

  // Update sub-fields
  const [updateField, setUpdateField] = useState<UpdateField>('start');
  const [newStartDate, setNewStartDate] = useState('');
  const [newStartTime, setNewStartTime] = useState('');
  const [newEndDate, setNewEndDate] = useState('');
  const [newEndTime, setNewEndTime] = useState('');

  const loadEmployees = useCallback(async () => {
    setEmployeesError(false);
    try {
      const res = await api.listEmployees();
      setEmployees(res);
    } catch {
      setEmployeesError(true);
    }
  }, [api]);

  useEffect(() => {
    if (!authLoading) loadEmployees();
  }, [authLoading, loadEmployees]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (employeeRef.current && !employeeRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Load sessions when date or employee changes (update/delete)
  useEffect(() => {
    if (step !== 2 || (action !== 'update' && action !== 'delete') || !employeeId || !sessionDate) return;
    setLoadingSessions(true);
    setSessions([]);
    setSelectedSessionId('');
    setSelectedSession(null);
    api
      .listSessions({ employeeId, dateFrom: sessionDate, dateTo: sessionDate })
      .then((r) => setSessions(r.data))
      .catch(() => {})
      .finally(() => setLoadingSessions(false));
  }, [step, sessionDate, employeeId, action]);

  // Load full session when selected
  useEffect(() => {
    if (!selectedSessionId) return;
    setLoadingSession(true);
    api
      .getSession(selectedSessionId)
      .then((s) => {
        setSelectedSession(s);
        const clockIn = (s.timeEvents ?? []).find((e) => e.eventType === 'clock_in');
        const clockOut = (s.timeEvents ?? []).find((e) => e.eventType === 'clock_out');
        if (clockIn) {
          setNewStartDate(format(parseISO(clockIn.eventTime), 'yyyy-MM-dd'));
          setNewStartTime(format(parseISO(clockIn.eventTime), 'HH:mm'));
        }
        if (clockOut) {
          setNewEndDate(format(parseISO(clockOut.eventTime), 'yyyy-MM-dd'));
          setNewEndTime(format(parseISO(clockOut.eventTime), 'HH:mm'));
        }
      })
      .catch(() => {})
      .finally(() => setLoadingSession(false));
  }, [selectedSessionId]);

  // Duration calculations
  const createDuration = (() => {
    if (!createDate || !clockInTime || !clockOutTime) return null;
    let outDt = new Date(`${createDate}T${clockOutTime}:00`);
    const inDt = new Date(`${createDate}T${clockInTime}:00`);
    if (outDt <= inDt) outDt = new Date(outDt.getTime() + 24 * 60 * 60 * 1000);
    return { workMinutes: Math.round((outDt.getTime() - inDt.getTime()) / 60000), breakMinutes: 0 };
  })();

  const updateDuration = (() => {
    if (!selectedSession?.timeEvents) return null;
    const overrides: { id: string; date: string; time: string }[] = [];
    const clockIn = selectedSession.timeEvents.find((e) => e.eventType === 'clock_in');
    const clockOut = selectedSession.timeEvents.find((e) => e.eventType === 'clock_out');
    if ((updateField === 'start' || updateField === 'both') && clockIn && newStartDate && newStartTime)
      overrides.push({ id: clockIn.id, date: newStartDate, time: newStartTime });
    if ((updateField === 'end' || updateField === 'both') && clockOut && newEndDate && newEndTime)
      overrides.push({ id: clockOut.id, date: newEndDate, time: newEndTime });
    return calcDuration(selectedSession.timeEvents, overrides);
  })();

  const selectedEmployee = employees.find((e) => e.id === employeeId);

  const handleNext = () => {
    if (!employeeId) return;
    setStep(2);
  };

  const handleSubmit = async () => {
    if (!description.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      if (action === 'create') {
        await api.createTicket({
          employeeId,
          description,
          corrections: [
            {
              action: 'create',
              eventType: 'clock_in',
              suggestedTime: new Date(`${createDate}T${clockInTime}:00`).toISOString(),
            },
            {
              action: 'create',
              eventType: 'clock_out',
              suggestedTime: new Date(`${createDate}T${clockOutTime}:00`).toISOString(),
            },
          ],
        });
      } else if (action === 'delete' && selectedSession) {
        await api.createTicket({
          sessionId: selectedSession.id,
          description,
          corrections: (selectedSession.timeEvents ?? []).map((e) => ({
            action: 'delete' as const,
            eventType: e.eventType,
            originalEventId: e.id,
          })),
        });
      } else if (action === 'update' && selectedSession) {
        const clockIn = selectedSession.timeEvents?.find((e) => e.eventType === 'clock_in');
        const clockOut = selectedSession.timeEvents?.find((e) => e.eventType === 'clock_out');
        const corrections: Parameters<typeof api.createTicket>[0]['corrections'] = [];
        if ((updateField === 'start' || updateField === 'both') && clockIn && newStartDate && newStartTime) {
          corrections.push({
            action: 'update',
            eventType: 'clock_in',
            originalEventId: clockIn.id,
            suggestedTime: new Date(`${newStartDate}T${newStartTime}:00`).toISOString(),
          });
        }
        if ((updateField === 'end' || updateField === 'both') && clockOut && newEndDate && newEndTime) {
          corrections.push({
            action: 'update',
            eventType: 'clock_out',
            originalEventId: clockOut.id,
            suggestedTime: new Date(`${newEndDate}T${newEndTime}:00`).toISOString(),
          });
        }
        if (corrections.length === 0) throw new Error('No times selected to update');
        await api.createTicket({ sessionId: selectedSession.id, description, corrections });
      }
      router.push('/apps/ticketing');
    } catch (err: any) {
      setError(err.message ?? t.ticketError);
      setSubmitting(false);
    }
  };

  const inputClass = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';
  const labelClass = 'block text-sm font-medium text-gray-700 mb-1';

  // ── STEP 1 ──────────────────────────────────────────────
  if (step === 1) {
    return (
      <div className="p-6 max-w-xl mx-auto">
        <button onClick={() => router.back()} className="text-sm text-blue-600 hover:underline mb-4 block">{t.back}</button>
        <h1 className="text-2xl font-bold mb-6">{t.newTicketTitle}</h1>

        <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-5">
          <div ref={employeeRef} className="relative">
            <label className={labelClass}>{t.colEmployee}</label>
            <div className="relative">
              <input
                type="text"
                value={employeeSearch}
                onChange={(e) => {
                  setEmployeeSearch(e.target.value);
                  setEmployeeId('');
                  setShowDropdown(true);
                }}
                onFocus={() => setShowDropdown(true)}
                placeholder={t.searchPlaceholder}
                className={`${inputClass} pr-8`}
              />
              {employeeId && (
                <button
                  type="button"
                  onClick={() => { setEmployeeId(''); setEmployeeSearch(''); setShowDropdown(true); }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-lg leading-none"
                >
                  ×
                </button>
              )}
            </div>
            {showDropdown && (
              <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-56 overflow-y-auto">
                {employees
                  .filter((e) =>
                    !employeeSearch || e.fullName.toLowerCase().includes(employeeSearch.toLowerCase())
                  )
                  .slice(0, 20)
                  .map((e) => (
                    <button
                      key={e.id}
                      type="button"
                      onMouseDown={() => {
                        setEmployeeId(e.id);
                        setEmployeeSearch(e.fullName);
                        setShowDropdown(false);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-sm hover:bg-blue-50 transition-colors ${
                        employeeId === e.id ? 'bg-blue-50 font-medium text-blue-700' : 'text-gray-800'
                      }`}
                    >
                      {e.fullName}
                    </button>
                  ))}
                {employeesError && (
                  <p className="px-4 py-3 text-sm text-red-500">Fehler beim Laden der Mitarbeiter.</p>
                )}
                {!employeesError && employees.filter((e) =>
                  !employeeSearch || e.fullName.toLowerCase().includes(employeeSearch.toLowerCase())
                ).length === 0 && (
                  <p className="px-4 py-3 text-sm text-gray-400">{t.noEmployeesFound}</p>
                )}
              </div>
            )}
          </div>

          <div>
            <label className={labelClass}>{t.ticketFieldAction}</label>
            <div className="grid grid-cols-3 gap-2 mt-1">
              {(['create', 'update', 'delete'] as TicketAction[]).map((a) => {
                const label = { create: t.ticketActionCreate, update: t.ticketActionUpdate, delete: t.ticketActionDelete }[a];
                const color = { create: 'blue', update: 'amber', delete: 'red' }[a];
                const active = action === a;
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAction(a)}
                    className={`py-2.5 px-3 rounded-lg text-sm font-medium border-2 transition-colors ${
                      active
                        ? color === 'blue' ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : color === 'amber' ? 'border-amber-500 bg-amber-50 text-amber-700'
                          : 'border-red-600 bg-red-50 text-red-700'
                        : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <button
          onClick={handleNext}
          disabled={!employeeId}
          className="mt-5 w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-40"
        >
          {t.ticketNext}
        </button>
      </div>
    );
  }

  // ── STEP 2 ──────────────────────────────────────────────
  const canSubmit =
    !!description.trim() &&
    (action === 'create'
      ? !!(createDate && clockInTime && clockOutTime)
      : !!(selectedSession && (action === 'delete' || (action === 'update' && (
          (updateField === 'start' && newStartDate && newStartTime) ||
          (updateField === 'end' && newEndDate && newEndTime) ||
          (updateField === 'both' && newStartDate && newStartTime && newEndDate && newEndTime)
        )))));

  return (
    <div className="p-6 max-w-xl mx-auto">
      <button onClick={() => setStep(1)} className="text-sm text-blue-600 hover:underline mb-4 block">{t.back}</button>
      <div className="flex items-center gap-2 mb-6">
        <h1 className="text-2xl font-bold">{t.newTicketTitle}</h1>
        <span className="text-sm text-gray-500">— {selectedEmployee?.fullName}</span>
      </div>

      <div className="space-y-4">

        {/* ── CREATE ── */}
        {action === 'create' && (
          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
            <div>
              <label className={labelClass}>{t.ticketFieldDate}</label>
              <input type="date" value={createDate} onChange={(e) => setCreateDate(e.target.value)} className={inputClass} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>{t.ticketFieldStart}</label>
                <input type="time" value={clockInTime} onChange={(e) => setClockInTime(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>{t.ticketFieldEnd}</label>
                <input type="time" value={clockOutTime} onChange={(e) => setClockOutTime(e.target.value)} className={inputClass} />
              </div>
            </div>
            {createDuration && (
              <div className="bg-blue-50 rounded-xl p-3 flex gap-6 text-sm">
                <div>
                  <span className="text-gray-500">{t.ticketCalcWork}: </span>
                  <span className="font-semibold text-blue-700">{fmtDuration(createDuration.workMinutes)}</span>
                </div>
                <div>
                  <span className="text-gray-500">{t.ticketCalcBreak}: </span>
                  <span className="font-semibold text-blue-700">{fmtDuration(createDuration.breakMinutes)}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── UPDATE / DELETE: session picker ── */}
        {(action === 'update' || action === 'delete') && (
          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
            <div>
              <label className={labelClass}>{t.ticketFieldDate}</label>
              <input type="date" value={sessionDate} onChange={(e) => setSessionDate(e.target.value)} className={inputClass} />
            </div>

            {loadingSessions && (
              <p className="text-sm text-gray-400">{t.ticketLoadingSessions}</p>
            )}
            {!loadingSessions && sessions.length === 0 && sessionDate && (
              <p className="text-sm text-amber-600">{t.ticketNoSessions}</p>
            )}
            {!loadingSessions && sessions.length > 0 && (
              <div>
                <label className={labelClass}>Sitzung</label>
                <div className="space-y-2">
                  {sessions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedSessionId(s.id)}
                      className={`w-full text-left px-4 py-3 rounded-xl border-2 text-sm transition-colors ${
                        selectedSessionId === s.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <span className="font-medium">{format(parseISO(s.date as unknown as string), 'dd.MM.yyyy')}</span>
                      {s.totalWorkMinutes != null && (
                        <span className="ml-2 text-gray-500">{fmtDuration(s.totalWorkMinutes)}</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── UPDATE: current times + new time inputs ── */}
        {action === 'update' && selectedSession && !loadingSession && (
          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
            {/* Current times (read-only info) */}
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">{t.ticketCurrentTimes}</p>
              <div className="flex gap-6 text-sm bg-gray-50 rounded-xl p-3">
                {(selectedSession.timeEvents ?? []).filter(e => e.eventType === 'clock_in' || e.eventType === 'clock_out').map((e) => (
                  <div key={e.id}>
                    <span className="text-gray-500">{e.eventType === 'clock_in' ? t.ticketFieldStart : t.ticketFieldEnd}: </span>
                    <span className="font-mono font-medium">{format(parseISO(e.eventTime), 'dd.MM.yyyy HH:mm')}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* What to update */}
            <div>
              <label className={labelClass}>{t.ticketUpdateWhat}</label>
              <div className="flex gap-2">
                {(['start', 'end', 'both'] as UpdateField[]).map((f) => {
                  const label = { start: t.ticketUpdateStart, end: t.ticketUpdateEnd, both: t.ticketUpdateBoth }[f];
                  return (
                    <button key={f} type="button" onClick={() => setUpdateField(f)}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium border-2 transition-colors ${
                        updateField === f ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}>
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* New start */}
            {(updateField === 'start' || updateField === 'both') && (
              <div>
                <label className={labelClass}>{t.ticketUpdateStart}</label>
                <div className="grid grid-cols-2 gap-2">
                  <input type="date" value={newStartDate} onChange={(e) => setNewStartDate(e.target.value)} className={inputClass} />
                  <input type="time" value={newStartTime} onChange={(e) => setNewStartTime(e.target.value)} className={inputClass} />
                </div>
              </div>
            )}

            {/* New end */}
            {(updateField === 'end' || updateField === 'both') && (
              <div>
                <label className={labelClass}>{t.ticketUpdateEnd}</label>
                <div className="grid grid-cols-2 gap-2">
                  <input type="date" value={newEndDate} onChange={(e) => setNewEndDate(e.target.value)} className={inputClass} />
                  <input type="time" value={newEndTime} onChange={(e) => setNewEndTime(e.target.value)} className={inputClass} />
                </div>
              </div>
            )}

            {/* Calculated duration */}
            {updateDuration && (
              <div className="bg-blue-50 rounded-xl p-3 flex gap-6 text-sm">
                <div>
                  <span className="text-gray-500">{t.ticketCalcWork}: </span>
                  <span className="font-semibold text-blue-700">{fmtDuration(updateDuration.workMinutes)}</span>
                </div>
                <div>
                  <span className="text-gray-500">{t.ticketCalcBreak}: </span>
                  <span className="font-semibold text-blue-700">{fmtDuration(updateDuration.breakMinutes)}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── DELETE: warning ── */}
        {action === 'delete' && selectedSession && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-sm text-red-700">
            ⚠ {t.ticketDeleteWarning}
          </div>
        )}

        {/* ── Description ── */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <label className={labelClass}>{t.fieldDescription}</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t.descriptionPlaceholder}
            className={`${inputClass} resize-none h-24`}
          />
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}

        <button
          onClick={handleSubmit}
          disabled={submitting || !canSubmit}
          className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-40"
        >
          {submitting ? t.savingTicket : t.createTicketBtn}
        </button>
      </div>
    </div>
  );
}
