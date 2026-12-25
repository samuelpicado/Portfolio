import { execFile } from 'node:child_process';
import { X509Certificate } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const FOLDER = new URL('./certificado/', import.meta.url);
const [KEY, CERTIFICATE] = ['llave.pem', 'certificado.pem'].map((name) => fileURLToPath(new URL(name, FOLDER)));
const TOOLS = ['openssl', 'C:/Program Files/Git/usr/bin/openssl.exe', 'C:/Program Files/Git/mingw64/bin/openssl.exe'];
const VIRTUAL = /zerotier|vethernet|virtual|vmware|wsl|tailscale|docker|\*/i;
const DAYS = 365;

const nets = Object.entries(networkInterfaces())
  .flatMap(([name, all]) => all.filter(({ family, internal }) => family === 'IPv4' && !internal).map(({ address }) => ({ name, address })))
  .filter(({ address }) => !address.startsWith('169.254.'));
export const addresses = nets.filter(({ name }) => !VIRTUAL.test(name)).map(({ address }) => address);

async function read() {
  const [key, cert] = await Promise.all([KEY, CERTIFICATE].map((file) => readFile(file, 'utf8')));
  const known = new X509Certificate(cert);
  const isAlive = new Date(known.validTo) - Date.now() > 864e5;
  if (!isAlive || !addresses.every((address) => known.checkIP(address))) throw new Error('El certificado es de otra red o ha caducado.');
  return { key, cert };
}

export async function getCertificate() {
  try {
    return await read();
  } catch {
    await mkdir(FOLDER, { recursive: true });
  }
  const names = ['DNS:localhost', 'IP:127.0.0.1', ...nets.map(({ address }) => `IP:${address}`)].join(',');
  for (const tool of TOOLS) {
    try {
      await promisify(execFile)(tool, [
        'req', '-x509', '-newkey', 'rsa:2048', '-sha256', '-nodes', '-days', String(DAYS), '-subj', '/CN=Servidor de casa',
        '-addext', `subjectAltName=${names}`, '-addext', 'extendedKeyUsage=serverAuth', '-keyout', KEY, '-out', CERTIFICATE,
      ]);
      return await read();
    } catch (problem) {
      if (problem.code !== 'ENOENT') console.error(problem.message);
    }
  }
  return undefined;
}
