/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@worktime/api-client', '@worktime/shared-types'],
  i18n: {
    locales: ['de', 'en', 'fa', 'es', 'pt'],
    defaultLocale: 'de',
  },
};

module.exports = nextConfig;
