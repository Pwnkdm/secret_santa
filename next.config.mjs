const extraDevOrigins = (process.env.ALLOWED_DEV_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ['mongoose', 'socket.io'],
  allowedDevOrigins: [
    'localhost',
    '127.0.0.1',
    '*.trycloudflare.com',
    'trycloudflare.com',
    '*.ngrok-free.app',
    '*.loca.lt',
    ...extraDevOrigins,
  ],
};

export default nextConfig;
