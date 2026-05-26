/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@worktime/api-client', '@worktime/shared-types', '@worktime/ui-components'],
};

module.exports = nextConfig;
