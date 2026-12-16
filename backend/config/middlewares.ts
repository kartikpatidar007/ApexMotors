import type { Core } from '@strapi/strapi';

const LAN_OR_TUNNEL_ORIGIN_REGEX =
  /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+|[a-z0-9-]+\.trycloudflare\.com|[a-z0-9-]+\.ngrok-free\.(app|dev)|[a-z0-9-]+\.ngrok\.io|[a-z0-9-]+\.vercel\.app)(:\d+)?$/;

const config: Core.Config.Middlewares = [
  'strapi::logger',
  'strapi::errors',
  {
    name: 'strapi::security',
    config: {
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'connect-src': ["'self'", 'https:', 'http:'],
          'img-src': ["'self'", 'data:', 'blob:', 'https:', 'http:'],
          'media-src': ["'self'", 'data:', 'blob:', 'https:', 'http:'],
          upgradeInsecureRequests: null,
        },
      },
    },
  },
  {
    name: 'strapi::cors',
    config: {
      headers: '*',
      origin: (ctx: any) => {
        const requestOrigin = ctx?.request?.header?.origin;
        const configuredOrigin = process.env.FRONTEND_URL || 'http://localhost:3000';
        if (!requestOrigin) return configuredOrigin;
        if (requestOrigin === configuredOrigin) return requestOrigin;
        if (
          process.env.ALLOW_LAN_CORS !== 'false' &&
          LAN_OR_TUNNEL_ORIGIN_REGEX.test(requestOrigin)
        ) {
          return requestOrigin;
        }
        return configuredOrigin;
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'],
    },
  },
  'strapi::poweredBy',
  'strapi::query',
  {
    name: 'strapi::body',
    config: {
      includeUnparsed: true,
    },
  },
  'strapi::session',
  'strapi::favicon',
  'strapi::public',
];

export default config;
