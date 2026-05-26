import { useRouter } from 'next/router';

const LANGUAGES = [
  { code: 'de', flag: '🇩🇪', label: 'DE' },
  { code: 'en', flag: '🇬🇧', label: 'EN' },
  { code: 'fa', flag: '🇮🇷', label: 'FA' },
  { code: 'es', flag: '🇪🇸', label: 'ES' },
  { code: 'pt', flag: '🇧🇷', label: 'PT' },
];

export function LanguageSelector() {
  const router = useRouter();
  return (
    <div className="flex gap-1.5 flex-wrap">
      {LANGUAGES.map((lang) => (
        <button
          key={lang.code}
          onClick={() => router.push(router.pathname, router.asPath, { locale: lang.code })}
          className={`
            px-3 py-1.5 rounded-lg text-xs font-semibold transition-all
            ${router.locale === lang.code
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
              : 'bg-white/8 text-gray-400 hover:bg-white/15 hover:text-white border border-white/10'}
          `}
        >
          {lang.flag} {lang.label}
        </button>
      ))}
    </div>
  );
}
