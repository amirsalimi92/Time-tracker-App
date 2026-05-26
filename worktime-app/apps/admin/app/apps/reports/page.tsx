'use client';
import { useState, useCallback } from 'react';
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, parseISO, getISOWeek, getYear } from 'date-fns';
import { useApi } from '../../../hooks/useApi';
import { useAuth } from '../../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';

type Tab = 'employee' | 'day' | 'week' | 'month';
type Preset = 'today' | 'week' | 'month' | 'custom';

interface DayRow { date: string; employeeCount: number; totalWorkMinutes: number; totalWorkHours: number; totalBreakMinutes: number; }
interface EmpRow { employeeId: string; employeeName: string; totalWorkMinutes: number; totalWorkHours: number; totalBreakMinutes: number; workDays: number; avgWorkMinutesPerDay: number; }
interface Overview { totalEmployees: number; totalSessions: number; totalWorkMinutes: number; totalWorkHours: number; totalBreakMinutes: number; }
interface ReportData { overview: Overview; byEmployee: EmpRow[]; byDay: DayRow[]; }

function fmtMins(m: number) {
  const h = Math.floor(m / 60);
  const min = m % 60;
  return h > 0 ? `${h}h ${min}m` : `${min}m`;
}

function groupByWeek(byDay: DayRow[]) {
  const map = new Map<string, { label: string; employees: number; work: number; brk: number; days: number }>();
  for (const d of byDay) {
    const date = parseISO(d.date);
    const week = getISOWeek(date);
    const year = getYear(date);
    const key = `${year}-W${String(week).padStart(2, '0')}`;
    const start = format(startOfWeek(date, { weekStartsOn: 1 }), 'dd.MM');
    const end = format(endOfWeek(date, { weekStartsOn: 1 }), 'dd.MM.yyyy');
    const existing = map.get(key) ?? { label: `${start} – ${end}`, employees: 0, work: 0, brk: 0, days: 0 };
    existing.employees = Math.max(existing.employees, d.employeeCount);
    existing.work += d.totalWorkMinutes;
    existing.brk += d.totalBreakMinutes;
    existing.days += 1;
    map.set(key, existing);
  }
  return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([key, v]) => ({ key, ...v }));
}

function groupByMonth(byDay: DayRow[]) {
  const map = new Map<string, { label: string; employees: number; work: number; brk: number; days: number }>();
  for (const d of byDay) {
    const date = parseISO(d.date);
    const key = format(date, 'yyyy-MM');
    const label = format(date, 'MMMM yyyy');
    const existing = map.get(key) ?? { label, employees: 0, work: 0, brk: 0, days: 0 };
    existing.employees = Math.max(existing.employees, d.employeeCount);
    existing.work += d.totalWorkMinutes;
    existing.brk += d.totalBreakMinutes;
    existing.days += 1;
    map.set(key, existing);
  }
  return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([key, v]) => ({ key, ...v }));
}

export default function ReportsPage() {
  const api = useApi();
  const { user } = useAuth();
  const { t } = useLanguage();

  const today = format(new Date(), 'yyyy-MM-dd');
  const [preset, setPreset] = useState<Preset>('month');
  const [dateFrom, setDateFrom] = useState(format(new Date(), 'yyyy-MM-01'));
  const [dateTo, setDateTo] = useState(today);
  const [tab, setTab] = useState<Tab>('employee');
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  const locationId = user?.locationId ?? undefined;

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await api.downloadExport({ locationId: locationId ?? '', dateFrom, dateTo });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `worktime-${dateFrom}-bis-${dateTo}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      setError(e.message ?? t.noData);
    } finally {
      setExporting(false);
    }
  };

  const applyPreset = (p: Preset) => {
    setPreset(p);
    const now = new Date();
    if (p === 'today') { setDateFrom(today); setDateTo(today); }
    else if (p === 'week') { setDateFrom(format(startOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd')); setDateTo(format(endOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd')); }
    else if (p === 'month') { setDateFrom(format(startOfMonth(now), 'yyyy-MM-dd')); setDateTo(format(endOfMonth(now), 'yyyy-MM-dd')); }
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getSummary({ locationId: locationId ?? '', dateFrom, dateTo }) as ReportData;
      setData(res);
    } catch (e: any) {
      setError(e.message ?? t.noData);
    } finally {
      setLoading(false);
    }
  }, [api, locationId, dateFrom, dateTo, t]);

  const weeks = data ? groupByWeek(data.byDay) : [];
  const months = data ? groupByMonth(data.byDay) : [];

  const thClass = 'px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide';
  const tdClass = 'px-4 py-3 text-sm';

  const PRESETS: [Preset, string][] = [
    ['today', t.presetToday],
    ['week', t.presetWeek],
    ['month', t.presetMonth],
    ['custom', t.presetCustom],
  ];

  const TABS: [Tab, string][] = [
    ['employee', t.tabEmployee],
    ['day', t.tabDay],
    ['week', t.tabWeek],
    ['month', t.tabMonth],
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t.reportsTitle}</h1>
        {data && (
          <button onClick={handleExport} disabled={exporting}
            className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50">
            {exporting
              ? <span className="w-3.5 h-3.5 border-2 border-white/50 border-t-white rounded-full animate-spin" />
              : <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
            }
            {exporting ? t.exporting : t.exportExcel}
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 mb-5">
        <div className="flex gap-2 mb-4">
          {PRESETS.map(([p, label]) => (
            <button key={p} onClick={() => applyPreset(p)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${preset === p ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{t.filterFrom}</label>
            <input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPreset('custom'); }}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{t.filterTo}</label>
            <input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPreset('custom'); }}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <button onClick={load} disabled={loading}
            className="bg-blue-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2">
            {loading && <span className="w-3.5 h-3.5 border-2 border-white/50 border-t-white rounded-full animate-spin" />}
            {loading ? t.loading : t.loadBtn}
          </button>
        </div>
      </div>

      {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">⚠ {error}</div>}

      {data && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
            {[
              { label: t.cardEmployees, value: data.overview.totalEmployees },
              { label: t.cardSessions, value: data.overview.totalSessions },
              { label: t.cardWorkHours, value: `${data.overview.totalWorkHours}h` },
              { label: t.colBreak, value: fmtMins(data.overview.totalBreakMinutes) },
            ].map((c) => (
              <div key={c.label} className="bg-white rounded-2xl border border-gray-200 p-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{c.label}</p>
                <p className="text-2xl font-bold text-gray-900">{c.value}</p>
              </div>
            ))}
          </div>

          <div className="flex gap-1 bg-gray-100 rounded-xl p-1 mb-4 w-fit">
            {TABS.map(([tabKey, label]) => (
              <button key={tabKey} onClick={() => setTab(tabKey)}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${tab === tabKey ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
                {label}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
            {tab === 'employee' && (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>{[t.colEmployee, t.colWorkDays, t.colAvgPerDay, t.colWorkTime, t.colBreak].map(h => <th key={h} className={thClass}>{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.byEmployee.length === 0
                    ? <tr><td colSpan={5} className="px-4 py-10 text-center text-gray-400">{t.noReportDataPeriod}</td></tr>
                    : data.byEmployee.map(r => (
                      <tr key={r.employeeId} className="hover:bg-gray-50">
                        <td className={`${tdClass} font-medium text-gray-900`}>{r.employeeName}</td>
                        <td className={tdClass}>{r.workDays}</td>
                        <td className={tdClass}>{fmtMins(r.avgWorkMinutesPerDay)}</td>
                        <td className={`${tdClass} font-semibold`}>{r.totalWorkHours}h <span className="text-gray-400 font-normal text-xs">({fmtMins(r.totalWorkMinutes)})</span></td>
                        <td className={`${tdClass} text-gray-500`}>{fmtMins(r.totalBreakMinutes)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}

            {tab === 'day' && (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>{[t.colDate, t.colEmployeeCount, t.colWorkTime, t.colBreak].map(h => <th key={h} className={thClass}>{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.byDay.length === 0
                    ? <tr><td colSpan={4} className="px-4 py-10 text-center text-gray-400">{t.noReportDataPeriod}</td></tr>
                    : data.byDay.map(r => (
                      <tr key={r.date} className="hover:bg-gray-50">
                        <td className={`${tdClass} font-medium`}>{format(parseISO(r.date), 'dd.MM.yyyy')}</td>
                        <td className={tdClass}>{r.employeeCount}</td>
                        <td className={`${tdClass} font-semibold`}>{r.totalWorkHours}h <span className="text-gray-400 font-normal text-xs">({fmtMins(r.totalWorkMinutes)})</span></td>
                        <td className={`${tdClass} text-gray-500`}>{fmtMins(r.totalBreakMinutes)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}

            {tab === 'week' && (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>{[t.tabWeek, t.colWorkDays, t.colEmployeeCount, t.colWorkTime, t.colBreak].map(h => <th key={h} className={thClass}>{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {weeks.length === 0
                    ? <tr><td colSpan={5} className="px-4 py-10 text-center text-gray-400">{t.noReportDataPeriod}</td></tr>
                    : weeks.map(r => (
                      <tr key={r.key} className="hover:bg-gray-50">
                        <td className={`${tdClass} font-medium`}>{r.label}</td>
                        <td className={tdClass}>{r.days}</td>
                        <td className={tdClass}>{r.employees}</td>
                        <td className={`${tdClass} font-semibold`}>{+(r.work/60).toFixed(2)}h <span className="text-gray-400 font-normal text-xs">({fmtMins(r.work)})</span></td>
                        <td className={`${tdClass} text-gray-500`}>{fmtMins(r.brk)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}

            {tab === 'month' && (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>{[t.tabMonth, t.colWorkDays, t.colEmployeeCount, t.colWorkTime, t.colBreak].map(h => <th key={h} className={thClass}>{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {months.length === 0
                    ? <tr><td colSpan={5} className="px-4 py-10 text-center text-gray-400">{t.noReportDataPeriod}</td></tr>
                    : months.map(r => (
                      <tr key={r.key} className="hover:bg-gray-50">
                        <td className={`${tdClass} font-medium`}>{r.label}</td>
                        <td className={tdClass}>{r.days}</td>
                        <td className={tdClass}>{r.employees}</td>
                        <td className={`${tdClass} font-semibold`}>{+(r.work/60).toFixed(2)}h <span className="text-gray-400 font-normal text-xs">({fmtMins(r.work)})</span></td>
                        <td className={`${tdClass} text-gray-500`}>{fmtMins(r.brk)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {!data && !loading && (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
          <div className="text-4xl mb-3">📊</div>
          <p className="text-gray-500 font-medium">{t.noReportData}</p>
        </div>
      )}
    </div>
  );
}
