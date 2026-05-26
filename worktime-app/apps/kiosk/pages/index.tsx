import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import type { GetServerSideProps } from 'next';
import { createApiClient } from '@worktime/api-client';
import type { KioskIdentifyResponse } from '@worktime/shared-types';
import { LanguageSelector } from '../components/LanguageSelector';

const LOCATION_ID = process.env.NEXT_PUBLIC_LOCATION_ID ?? '';

export default function KioskHome() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [alias, setAlias] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    inputRef.current?.focus();
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const timeStr = now ? now.toLocaleTimeString(router.locale ?? 'de', { hour: '2-digit', minute: '2-digit' }) : '--:--';
  const secStr  = now ? now.toLocaleTimeString(router.locale ?? 'de', { second: '2-digit' }).replace(/^.*:/, '') : '--';
  const dateStr = now ? now.toLocaleDateString(router.locale ?? 'de', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }) : '';

  const handleIdentify = async () => {
    if (!alias.trim() || loading) return;
    setLoading(true);
    setError('');
    try {
      const api = createApiClient();
      const res: KioskIdentifyResponse = await api.kioskIdentify({
        alias: alias.trim(),
        locationId: LOCATION_ID,
      });
      sessionStorage.setItem('kiosk_session_events', JSON.stringify(res.sessionEvents ?? []));
      sessionStorage.setItem('kiosk_month_work', String(res.monthWorkMinutes ?? 0));
      router.push({
        pathname: '/session',
        query: {
          employeeId: res.employeeId,
          name: res.fullName,
          state: res.state,
          sessionId: res.sessionId ?? '',
        },
      });
    } catch (err: any) {
      setError(err?.status === 401 ? t('error_not_found') : t('error_network'));
      setAlias('');
      inputRef.current?.focus();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">

      {/* Thin top bar */}
      <div className="bg-white border-b border-gray-200 px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-blue-600 rounded-md flex items-center justify-center">
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth="2.5">
              <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" strokeLinecap="round" />
            </svg>
          </div>
          <span className="font-semibold text-gray-800 text-sm">WorkTime</span>
        </div>
        <LanguageSelector />
      </div>

      {/* Center content */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-lg">

          {/* Clock block */}
          <div className="text-center mb-8">
            <div className="text-6xl font-black text-gray-900 tabular-nums tracking-tight leading-none">
              {timeStr}
              <span className="text-2xl text-gray-400 font-semibold ml-2 tabular-nums">{secStr}</span>
            </div>
            <p className="text-gray-500 text-sm mt-2 capitalize">{dateStr}</p>
          </div>

          {/* Login card */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
            <div className="mb-6">
              <h1 className="text-xl font-bold text-gray-900">{t('enterAlias')}</h1>
              <p className="text-gray-500 text-sm mt-1">Alias eingeben und mit Enter bestätigen</p>
            </div>

            <input
              ref={inputRef}
              type="password"
              value={alias}
              onChange={(e) => { setAlias(e.target.value); setError(''); }}
              onKeyDown={(e) => e.key === 'Enter' && handleIdentify()}
              placeholder={t('aliasPlaceholder')}
              autoComplete="off"
              className={`
                w-full rounded-xl px-4 py-3.5 text-base outline-none transition-all border-2
                font-mono tracking-widest text-gray-900 placeholder-gray-400
                ${error
                  ? 'border-red-400 bg-red-50 focus:border-red-500'
                  : 'border-gray-200 bg-gray-50 focus:border-blue-500 focus:bg-white'}
              `}
            />

            {error && (
              <p className="text-red-500 text-sm mt-2 flex items-center gap-1.5">
                <svg width="14" height="14" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {error}
              </p>
            )}

            <button
              onClick={handleIdentify}
              disabled={loading || !alias.trim()}
              className="mt-4 w-full py-3.5 rounded-xl font-semibold text-white text-sm
                bg-blue-600 hover:bg-blue-700 active:bg-blue-800 transition-colors
                disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/60 border-t-white rounded-full animate-spin" />
                  Wird geprüft…
                </span>
              ) : t('identify')}
            </button>

            <p className="text-center text-gray-400 text-xs mt-5">
              Drücken Sie <kbd className="px-1.5 py-0.5 rounded-md bg-gray-100 border border-gray-300 text-gray-600 font-mono text-xs">Enter</kbd> zum Bestätigen
            </p>
          </div>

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
