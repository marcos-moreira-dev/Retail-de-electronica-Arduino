import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, '..', 'public');
const target = path.join(publicDir, 'runtime-config.js');

const apiBaseUrl = (process.env.PUBLIC_ADMIN_API_BASE_URL || '/api/v1').trim() || '/api/v1';

await mkdir(publicDir, { recursive: true });
await writeFile(
  target,
  `window.__ADMIN_RUNTIME_CONFIG__ = {\n  apiBaseUrl: ${JSON.stringify(apiBaseUrl)}\n};\n`,
  'utf8',
);

console.log(`[admin-app] runtime-config.js generado con apiBaseUrl=${apiBaseUrl}`);
