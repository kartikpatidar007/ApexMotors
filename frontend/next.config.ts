import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    'anybody-manual-tubular.ngrok-free.dev',
    '*.ngrok-free.dev',
    '*.ngrok-free.app',
    '*.ngrok.io',
    '*.trycloudflare.com',
    '172.20.10.5',
    'localhost',
    '127.0.0.1',
  ],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
      { protocol: 'http', hostname: '**', port: '1337' },
    ],
  },
  async rewrites() {
    const backendUrl =
      process.env.STRAPI_INTERNAL_URL ||
      process.env.NEXT_PUBLIC_STRAPI_URL ||
      'http://127.0.0.1:1337';
    return [
      {
        source: '/strapi-proxy/api/:path*',
        destination: `${backendUrl}/api/:path*`,
      },
      {
        source: '/uploads/:path*',
        destination: `${backendUrl}/uploads/:path*`,
      },
    ];
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
