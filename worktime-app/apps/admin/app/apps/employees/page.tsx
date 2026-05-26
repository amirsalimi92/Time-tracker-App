'use client';
import { useEffect, useState, useCallback, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useApi } from '../../../hooks/useApi';
import { useAuth } from '../../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { ApiError } from '@worktime/api-client';
import type { Employee, UserRole } from '@worktime/shared-types';

const ROLES: UserRole[] = ['employee', 'shift_manager', 'manager', 'super_admin'];
const DEFAULT_LOCATION_ID = '00000000-0000-0000-0000-000000000001';
const emptyForm = { fullName: '', email: '', phone: '', role: 'employee' as UserRole, alias: '', adminUsername: '', adminPassword: '' };
type Toast = { id: number; type: 'success' | 'error'; message: string };

export default function EmployeesPage() {
  const api = useApi();
  const { user, isLoading: authLoading, logout } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const ROLE_LABELS: Record<string, string> = {
    super_admin: t.roleSuperAdmin,
    manager: t.roleManager,
    shift_manager: t.roleShiftManager,
    employee: t.roleEmployee,
  };

  const addToast = (type: 'success' | 'error', message: string) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((tk) => tk.id !== id)), 3500);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const locationId = user?.locationId ?? undefined;
      const res = await api.listEmployees(locationId ? { locationId } : undefined);
      setEmployees(res);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        logout();
        router.push('/login');
        return;
      }
      addToast('error', t.noData);
    } finally {
      setLoading(false);
    }
  }, [api, user?.locationId, logout, router, t]);

  useEffect(() => {
    if (!authLoading) load();
  }, [authLoading, load]);

  const openCreate = () => { setForm(emptyForm); setEditId(null); setShowForm(true); setFormError(''); };
  const openEdit = (emp: Employee) => {
    setForm({ fullName: emp.fullName, email: emp.email ?? '', phone: emp.phone ?? '', role: emp.role, alias: emp.alias ?? '', adminUsername: emp.adminUsername ?? '', adminPassword: '' });
    setEditId(emp.id);
    setShowForm(true);
    setFormError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const dto = {
        fullName: form.fullName,
        email: form.email || undefined,
        phone: form.phone || undefined,
        role: form.role,
        alias: form.alias || undefined,
        adminUsername: form.adminUsername || undefined,
        adminPassword: form.adminPassword || undefined,
        locationId: user?.locationId ?? DEFAULT_LOCATION_ID,
      };
      if (editId) {
        await api.updateEmployee(editId, dto);
        addToast('success', `${form.fullName} — ${t.saved}`);
      } else {
        await api.createEmployee(dto);
        addToast('success', `${form.fullName} — ${t.saved}`);
      }
      setShowForm(false);
      load();
    } catch (err: any) {
      setFormError(err.message ?? t.noData);
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (emp: Employee) => {
    if (!confirm(`${emp.fullName} — ${t.deactivate}?`)) return;
    try {
      await api.deleteEmployee(emp.id);
      addToast('success', `${emp.fullName} — ${t.saved}`);
      load();
    } catch {
      addToast('error', t.noData);
    }
  };

  const handleHardDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.hardDeleteEmployee(deleteTarget.id);
      addToast('success', `${deleteTarget.fullName} — ${t.deleteEmployee}`);
      setDeleteTarget(null);
      load();
    } catch (err: any) {
      addToast('error', err.message ?? t.noData);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const initials = (name: string) =>
    name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  const filtered = employees.filter((emp) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      emp.fullName.toLowerCase().includes(q) ||
      (emp.alias ?? '').toLowerCase().includes(q) ||
      (emp.adminUsername ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Toast notifications */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((tk) => (
          <div key={tk.id} className={`flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-medium transition-all
            ${tk.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'}`}>
            <span>{tk.type === 'success' ? '✓' : '⚠'}</span>
            {tk.message}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t.employeesTitle}</h1>
          {!loading && (
            <p className="text-sm text-gray-500 mt-0.5">
              {filtered.length === employees.length
                ? `${employees.length} ${t.entriesTotal}`
                : `${filtered.length} / ${employees.length}`}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={() => load()} disabled={loading}
            className="px-3 py-2 rounded-lg text-sm font-semibold text-gray-600 hover:bg-gray-100 border border-gray-200 disabled:opacity-40">
            {t.refresh}
          </button>
          <button onClick={openCreate}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-1.5">
            <span className="text-base leading-none">+</span> {t.addEmployee}
          </button>
        </div>
      </div>

      {/* Search bar */}
      <div className="relative mb-4">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35" strokeLinecap="round"/>
        </svg>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.searchPlaceholder}
          className="w-full pl-9 pr-9 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        {search && (
          <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round"/>
            </svg>
          </button>
        )}
      </div>

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-40 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="#ef4444" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900">{t.confirmDeleteTitle}</h2>
                <p className="text-sm text-gray-500 mt-0.5">{t.confirmDeleteBody}</p>
              </div>
            </div>
            <p className="text-sm text-gray-700 bg-gray-50 rounded-lg px-3 py-2 mb-5">
              <span className="font-semibold">{deleteTarget.fullName}</span>
            </p>
            <div className="flex gap-2">
              <button onClick={handleHardDelete} disabled={deleting}
                className="flex-1 bg-red-600 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-red-700 disabled:opacity-50">
                {deleting ? t.saving : t.confirmDeleteBtn}
              </button>
              <button onClick={() => setDeleteTarget(null)} disabled={deleting}
                className="flex-1 bg-gray-100 text-gray-700 py-2.5 rounded-lg text-sm font-semibold hover:bg-gray-200 disabled:opacity-50">
                {t.cancel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-40 p-4">
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-4">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-lg font-bold">{editId ? t.editEmployee : t.addEmployee}</h2>
              <button type="button" onClick={() => setShowForm(false)}
                className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
            </div>

            {[
              { label: `${t.fieldFullName} *`, key: 'fullName', required: true },
              { label: t.fieldEmail, key: 'email', type: 'email' },
              { label: t.fieldPhone, key: 'phone' },
              { label: t.fieldAlias, key: 'alias' },
              { label: t.fieldAdminUsername, key: 'adminUsername' },
              { label: t.fieldPassword, key: 'adminPassword', type: 'password', placeholder: editId ? '••••••••' : '', hint: editId ? t.passwordHint : undefined },
            ].map(({ label, key, required, type, placeholder, hint }) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{label}</label>
                <input type={type ?? 'text'} required={required}
                  value={(form as any)[key]}
                  placeholder={placeholder ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                {hint && <p className="text-xs text-gray-400 mt-0.5">{hint}</p>}
              </div>
            ))}

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{t.fieldRole}</label>
              <select value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value as UserRole }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
            </div>

            {formError && (
              <p className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-lg">⚠ {formError}</p>
            )}

            <div className="flex gap-2 pt-1">
              <button type="submit" disabled={saving}
                className="flex-1 bg-blue-600 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50">
                {saving ? t.saving : t.save}
              </button>
              <button type="button" onClick={() => setShowForm(false)}
                className="flex-1 bg-gray-100 text-gray-700 py-2.5 rounded-lg text-sm font-semibold hover:bg-gray-200">
                {t.cancel}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-12 text-center">
            <div className="inline-block w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-3" />
            <p className="text-gray-400 text-sm">{t.loading}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <div className="text-4xl mb-3">{employees.length === 0 ? '👤' : '🔍'}</div>
            <p className="text-gray-500 font-medium">{t.noEmployeesFound}</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {[t.colEmployee, t.fieldEmail, t.fieldRole, t.colStatus, t.colActions].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((emp) => (
                <tr key={emp.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                        {initials(emp.fullName)}
                      </div>
                      <span className="font-medium text-gray-900">{emp.fullName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{emp.email ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">
                      {ROLE_LABELS[emp.role]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${emp.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                      {emp.isActive ? t.statusActive : 'Inaktiv'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-3">
                      <button onClick={() => openEdit(emp)}
                        className="text-xs text-blue-600 hover:text-blue-800 font-medium">
                        {t.editEmployee.split(' ')[0]}
                      </button>
                      {emp.isActive && (
                        <button onClick={() => handleDeactivate(emp)}
                          className="text-xs text-orange-500 hover:text-orange-700 font-medium">
                          {t.deactivate}
                        </button>
                      )}
                      <button onClick={() => setDeleteTarget(emp)}
                        className="text-xs text-red-500 hover:text-red-700 font-medium">
                        {t.deleteEmployee}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
