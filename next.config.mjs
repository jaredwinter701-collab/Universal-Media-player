/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The UI and watch-party packages ship TypeScript source; Next compiles them.
  transpilePackages: ['@media-player/core', '@media-player/ui', '@media-player/watch-party'],
};

export default nextConfig;
