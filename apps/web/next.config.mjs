/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@clinicops/shared'],
  experimental: {
    typedRoutes: false
  }
};
export default nextConfig;
