import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, '..', 'public');
const target = path.join(publicDir, 'runtime-config.js');

const apiBaseUrl = (process.env.PUBLIC_STOREFRONT_API_BASE_URL || '/api/v1').trim() || '/api/v1';
const googleClientId = (process.env.PUBLIC_STOREFRONT_GOOGLE_CLIENT_ID || '').trim();
const allowedOrigins = (process.env.PUBLIC_STOREFRONT_ALLOWED_ORIGINS || '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

const effectiveOrigins =
  allowedOrigins.length > 0
    ? allowedOrigins
    : ['http://localhost:4200', 'http://127.0.0.1:4200'];

await mkdir(publicDir, { recursive: true });
await writeFile(
  target,
  `window.__STOREFRONT_RUNTIME_CONFIG__ = {\n  apiBaseUrl: ${JSON.stringify(apiBaseUrl)},\n  googleClientId: ${JSON.stringify(googleClientId)},\n  googleAllowedOrigins: ${JSON.stringify(effectiveOrigins)}\n};\n`,
  'utf8',
);

console.log(
  `[storefront] runtime-config.js generado con apiBaseUrl=${apiBaseUrl} y ${effectiveOrigins.length} origen(es) permitidos.`,
);
