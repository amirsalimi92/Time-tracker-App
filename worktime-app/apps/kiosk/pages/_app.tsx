import type { AppProps } from 'next/app';
import { appWithTranslation } from 'next-i18next';
import '../app/globals.css';

function KioskApp({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />;
}

export default appWithTranslation(KioskApp);
