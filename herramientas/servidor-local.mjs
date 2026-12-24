import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { answer } from '../servidor/routes.mjs';
import './llaves.mjs';

// The whole site as it is once published, padlock and photos included:
//
//   node herramientas/servidor-local.mjs

const PORT = Number(process.env.PORT) || 4180;
const ROOT = fileURLToPath(new URL('../public/', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8',
};

async function sendFile(path, response) {
  const file = join(ROOT, normalize(decodeURIComponent(path)));
  const info = file.startsWith(ROOT) && await stat(file).catch(() => null);
  if (info && info.isDirectory()) {
    if (!path.endsWith('/')) return response.writeHead(308, { location: `${path}/` }).end();
    return sendFile(`${path}index.html`, response);
  }
  // The private files are not published: they only come through the padlock.
  if (!info || file.startsWith(join(ROOT, 'assets', 'privado'))) return response.writeHead(404).end('No está.');
  response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'content-length': info.size, 'cache-control': 'no-cache' });
  return createReadStream(file).pipe(response);
}

const server = createServer(async (asked, response) => {
  try {
    const { pathname } = new URL(asked.url, 'http://localhost');
    if (!pathname.startsWith('/api/aniversario')) return await sendFile(pathname, response);
    const { method } = asked;
    const left = new AbortController();
    response.on('close', () => left.abort());
    const hasBody = method !== 'GET' && method !== 'HEAD';
    const given = await answer(new Request(`http://${asked.headers.host}${asked.url}`, {
      method, headers: asked.headers, signal: left.signal, ...(hasBody ? { body: Readable.toWeb(asked), duplex: 'half' } : {}),
    }));
    response.writeHead(given.status === 499 ? 400 : given.status, Object.fromEntries(given.headers));
    if (!given.body) return response.end();
    return Readable.fromWeb(given.body).on('error', () => response.destroy()).pipe(response);
  } catch (problem) {
    console.error(problem);
    return response.headersSent ? response.destroy() : response.writeHead(500).end();
  }
});
server.listen(PORT, () => console.log(`Abre http://localhost:${PORT}/aniversario/`));
