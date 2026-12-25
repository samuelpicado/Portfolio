import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createServer as createSafeServer } from 'node:https';
import { extname, join, normalize } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { answer } from '../servidor/routes.mjs';
import { addresses, getCertificate } from './certificado.mjs';
import './llaves.mjs';

const PORT = Number(process.env.PORT) || 4180;
const SAFE_PORT = PORT + 1;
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
  if (!info || file.startsWith(join(ROOT, 'assets', 'privado'))) return response.writeHead(404).end('No está.');
  response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'content-length': info.size, 'cache-control': 'no-cache' });
  return createReadStream(file).pipe(response);
}

async function attend(asked, response) {
  try {
    const { pathname } = new URL(asked.url, 'http://localhost');
    if (!pathname.startsWith('/api/aniversario')) return await sendFile(pathname, response);
    const { method } = asked;
    const left = new AbortController();
    response.on('close', () => left.abort());
    const hasBody = method !== 'GET' && method !== 'HEAD';
    const given = await answer(new Request(`http${asked.socket.encrypted ? 's' : ''}://${asked.headers.host}${asked.url}`, {
      method, headers: asked.headers, signal: left.signal, ...(hasBody ? { body: Readable.toWeb(asked), duplex: 'half' } : {}),
    }));
    response.writeHead(given.status === 499 ? 400 : given.status, Object.fromEntries(given.headers));
    if (!given.body) return response.end();
    return Readable.fromWeb(given.body).on('error', () => response.destroy()).pipe(response);
  } catch (problem) {
    console.error(problem);
    return response.headersSent ? response.destroy() : response.writeHead(500).end();
  }
}

let isSafe = false;
const HERE = ['localhost', '127.0.0.1', '[::1]'];
function receive(asked, response) {
  const { hostname } = new URL(`http://${asked.headers.host ?? 'localhost'}`);
  if (!isSafe || HERE.includes(hostname)) return attend(asked, response);
  return response.writeHead(307, { location: `https://${hostname}:${SAFE_PORT}${asked.url}` }).end();
}

createServer(receive).listen(PORT, () => console.log(`En este equipo: http://localhost:${PORT}/aniversario/`));

const certificate = await getCertificate();
if (certificate) {
  createSafeServer(certificate, attend)
    .on('error', ({ message }) => console.error(`Sin dirección para el teléfono: ${message}`))
    .listen(SAFE_PORT, () => {
      isSafe = true;
      addresses.forEach((address) => console.log(`En el teléfono, con la misma wifi: https://${address}:${SAFE_PORT}/aniversario/`));
    });
} else console.log('Sin openssl no hay dirección segura para el teléfono: la cámara y el giroscopio no funcionarán en él.');
