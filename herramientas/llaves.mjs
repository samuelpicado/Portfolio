import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';

['.env.local', '.env'].map((name) => fileURLToPath(new URL(`../${name}`, import.meta.url)))
  .filter(existsSync).forEach((file) => loadEnvFile(file));
