import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import dotenv from 'dotenv';

const rootDir = resolve(__dirname, '..');
const candidateFiles = ['.env.test.local', '.env.test', '.env.local', '.env'];

for (const fileName of candidateFiles) {
  const filePath = resolve(rootDir, fileName);

  if (existsSync(filePath)) {
    dotenv.config({
      path: filePath,
      override: false,
      quiet: true
    });
  }
}
