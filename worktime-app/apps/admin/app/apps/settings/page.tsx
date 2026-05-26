'use client';
import { useEffect, useState } from 'react';
import { useApi } from '../../../hooks/useApi';
import { useAuth } from '../../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { type Lang, LANG_LABELS } from '../../../i18n/translations';

type Toast = { id: number; type: 'success' | 'error'; message: string };

export default function SettingsPage() {
  const api = useApi();
  const { user } = useAuth();
  const { t, lang, setLang } = useLanguage();
  const [kioskActive, setKioskActive] = useState(true);
  const [maxBreak, setMaxBreak] = useState(60);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = (type: 'success' | 'error', message: string) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((tk) => tk.id !== id)), 3000);
  };

  useEffect(() => {
    api.getSettings(user?.locationId ?? undefined).then((s: any) => {
      if (s.kiosk_active !== undefined) setKioskActive(s.kiosk_active === true || s.kiosk_active === 'true');
      if (s.max_break_minutes !== undefined) setMaxBreak(Number(s.max_break_minutes));
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updateSetting('kiosk_active', kioskActive, user?.locationId ?? undefined);
      await api.updateSetting('max_break_minutes', maxBreak, user?.locationId ?? undefined);
      addToast('success', t.saved);
    } catch {
      addToast('error', t.noData);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      {/* Toast notifications */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((tk) => (
          <div key={tk.id} className={`flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-medium
            ${tk.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'}`}>
            <span>{tk.type === 'success' ? '✓' : '⚠'}</span>
            {tk.message}
          </div>
        ))}
      </div>

      <h1 className="text-2xl font-bold mb-6">{t.settingsTitle}</h1>

      {loading ? (
        <div className="text-gray-400">{t.loading}</div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900">{t.settingKioskActive}</p>
              <p className="text-sm text-gray-500">{t.settingKioskActiveDesc}</p>
            </div>
            <button
              onClick={() => setKioskActive((v) => !v)}
              className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${kioskActive ? 'bg-blue-600' : 'bg-gray-300'}`}
            >
              <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${kioskActive ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>

          <div>
            <label className="block font-medium text-gray-900 mb-1">{t.settingMaxBreak}</label>
            <p className="text-sm text-gray-500 mb-2">{t.settingMaxBreakDesc}</p>
            <input
              type="number"
              min={0}
              max={240}
              value={maxBreak}
              onChange={(e) => setMaxBreak(Number(e.target.value))}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-32"
            />
          </div>

          <div>
            <label className="block font-medium text-gray-900 mb-1">{t.settingLanguage}</label>
            <p className="text-sm text-gray-500 mb-2">{t.settingLanguageDesc}</p>
            <div className="flex gap-2 flex-wrap">
              {(Object.entries(LANG_LABELS) as [Lang, string][]).map(([code, label]) => (
                <button
                  key={code}
                  onClick={() => setLang(code)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                    lang === code
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className="bg-blue-600 text-white px-6 py-2.5 rounded-lg font-semibold text-sm hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? t.saving : t.save}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
