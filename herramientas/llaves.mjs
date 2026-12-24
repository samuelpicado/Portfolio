import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';

// The keys of this PC, which Git leaves out: `.env.local`, or `.env` for whoever has
// called it that way.
['.env.local', '.env'].map((name) => fileURLToPath(new URL(`../${name}`, import.meta.url)))
  .filter(existsSync).forEach((file) => loadEnvFile(file));
