'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { useApi } from '../../../hooks/useApi';
import { useAuth } from '../../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import type { CorrectionTicket } from '@worktime/shared-types';

const STATUS_COLOR: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  cancelled: 'bg-gray-100 text-gray-500',
};

const ACTION_COLOR: Record<string, string> = {
  create: 'bg-blue-100 text-blue-700',
  update: 'bg-orange-100 text-orange-700',
  delete: 'bg-red-100 text-red-700',
};

function getTicketType(tk: CorrectionTicket): 'create' | 'update' | 'delete' {
  if (!tk.sessionId && tk.employeeId) return 'create';
  if (tk.corrections?.length && tk.corrections.every((c) => c.action === 'delete')) return 'delete';
  return 'update';
}

function getTargetEmployee(tk: CorrectionTicket): string {
  if (!tk.sessionId) return tk.employee?.fullName ?? '—';
  return tk.session?.employee?.fullName ?? '—';
}

function getTicketDate(tk: CorrectionTicket): Date | null {
  if (!tk.sessionId) {
    const clockIn = tk.corrections?.find((c) => c.eventType === 'clock_in');
    return clockIn?.suggestedTime ? new Date(clockIn.suggestedTime) : null;
  }
  return tk.session?.date ? new Date(tk.session.date) : null;
}

export default function TicketingPage() {
  const api = useApi();
  const { user } = useAuth();
  const { t } = useLanguage();
  const [tickets, setTickets] = useState<CorrectionTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [actionId, setActionId] = useState('');

  const STATUS_LABEL: Record<string, string> = {
    pending: t.ticketStatusPending,
    approved: t.ticketStatusApproved,
    rejected: t.ticketStatusRejected,
    cancelled: t.ticketStatusCancelled,
  };

  const ACTION_LABEL: Record<string, string> = {
    create: t.ticketActionCreate,
    update: t.ticketActionUpdate,
    delete: t.ticketActionDelete,
  };

  const EVENT_LABEL: Record<string, string> = {
    clock_in: t.eventClockIn,
    break_start: t.eventBreakStart,
    break_end: t.eventBreakEnd,
    clock_out: t.eventClockOut,
  };

  async function load() {
    setLoading(true);
    try {
      const res = await api.listTickets({
        status: statusFilter || undefined,
        locationId: user?.locationId ?? undefined,
      });
      setTickets(res);
    } catch {}
    setLoading(false);
  }

  useEffect(() => { load(); }, [statusFilter]);

  const canReview = user?.role === 'manager' || user?.role === 'super_admin';

  const handleApprove = async (id: string) => {
    await api.approveTicket(id, { reviewNote });
    setActionId('');
    setReviewNote('');
    load();
  };

  const handleReject = async (id: string) => {
    await api.rejectTicket(id, { reviewNote });
    setActionId('');
    setReviewNote('');
    load();
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">{t.ticketingTitle}</h1>
        <Link href="/apps/ticketing/new"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700">
          {t.newTicket}
        </Link>
      </div>

      <div className="mb-4 flex gap-2 flex-wrap">
        {(['', 'pending', 'approved', 'rejected', 'cancelled'] as const).map((s) => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${statusFilter === s ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}>
            {s ? STATUS_LABEL[s] : t.all}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400">{t.loading}</div>
        ) : tickets.length === 0 ? (
          <div className="p-8 text-center text-gray-400">{t.noTickets}</div>
        ) : (
          tickets.map((tk) => {
            const type = getTicketType(tk);
            const employeeName = getTargetEmployee(tk);
            const ticketDate = getTicketDate(tk);

            return (
              <div key={tk.id} className="border-b border-gray-100 last:border-0 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    {/* Badges */}
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLOR[tk.status]}`}>
                        {STATUS_LABEL[tk.status]}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${ACTION_COLOR[type]}`}>
                        {ACTION_LABEL[type]}
                      </span>
                      <span className="text-xs text-gray-400">#{tk.id.slice(0, 8)}</span>
                    </div>

                    {/* Employee + Date */}
                    <div className="flex items-center gap-3 mb-1">
                      <span className="text-sm font-semibold text-gray-800">{employeeName}</span>
                      {ticketDate && (
                        <span className="text-sm text-gray-500">{format(ticketDate, 'dd.MM.yyyy')}</span>
                      )}
                    </div>

                    {/* Description */}
                    <p className="text-sm text-gray-600 mb-2">{tk.description}</p>

                    {/* Correction details */}
                    {tk.corrections && tk.corrections.length > 0 && (
                      <div className="bg-gray-50 rounded-lg px-3 py-2 mb-2 space-y-1">
                        {type === 'create' && tk.corrections.map((c) => (
                          <div key={c.id} className="flex items-center gap-2 text-xs">
                            <span className="text-gray-500 w-32 shrink-0">{EVENT_LABEL[c.eventType] ?? c.eventType}</span>
                            <span className="font-mono text-blue-700">
                              {c.suggestedTime ? format(new Date(c.suggestedTime), 'dd.MM.yyyy HH:mm') : '—'}
                            </span>
                          </div>
                        ))}
                        {type === 'update' && tk.corrections.map((c) => (
                          <div key={c.id} className="flex items-center gap-2 text-xs">
                            <span className="text-gray-500 w-32 shrink-0">{EVENT_LABEL[c.eventType] ?? c.eventType}</span>
                            <span className="font-mono text-gray-400 line-through">
                              {c.originalTime ? format(new Date(c.originalTime), 'HH:mm') : '—'}
                            </span>
                            <span className="text-gray-400">→</span>
                            <span className="font-mono text-orange-700">
                              {c.suggestedTime ? format(new Date(c.suggestedTime), 'dd.MM.yyyy HH:mm') : '—'}
                            </span>
                          </div>
                        ))}
                        {type === 'delete' && (
                          <p className="text-xs text-red-600 font-medium">{t.ticketDeleteWarning}</p>
                        )}
                      </div>
                    )}

                    {/* Created by + date */}
                    <p className="text-xs text-gray-400">
                      von {tk.createdBy?.fullName ?? '—'} · {format(new Date(tk.createdAt), 'dd.MM.yyyy HH:mm')}
                    </p>

                    {/* Review note (if reviewed) */}
                    {tk.reviewNote && (
                      <p className="text-xs text-gray-500 mt-1 italic">„{tk.reviewNote}"</p>
                    )}
                  </div>

                  {canReview && tk.status === 'pending' && (
                    <button onClick={() => setActionId(actionId === tk.id ? '' : tk.id)}
                      className="text-xs px-3 py-1.5 bg-gray-100 rounded-lg hover:bg-gray-200 shrink-0">
                      {t.reviewBtn}
                    </button>
                  )}
                </div>

                {actionId === tk.id && (
                  <div className="mt-3 border-t border-gray-100 pt-3 space-y-2">
                    <textarea value={reviewNote} onChange={(e) => setReviewNote(e.target.value)}
                      placeholder={t.reviewNotePlaceholder}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm resize-none h-20" />
                    <div className="flex gap-2">
                      <button onClick={() => handleApprove(tk.id)}
                        className="px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700">{t.approveBtn}</button>
                      <button onClick={() => handleReject(tk.id)}
                        className="px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700">{t.rejectBtn}</button>
                      <button onClick={() => setActionId('')}
                        className="px-4 py-2 bg-gray-100 text-gray-700 text-sm rounded-lg hover:bg-gray-200">{t.cancel}</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
