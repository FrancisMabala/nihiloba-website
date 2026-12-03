import {createHmac} from 'node:crypto';
import {isIP} from 'node:net';

/** Render supplies this header at its edge; never use caller-controlled X-Forwarded-For. */
export function registrationProxySource(request: Request, secret: string): string | null {
  if (Buffer.byteLength(secret, 'utf8') < 32) return null;
  const ip=request.headers.get('cf-connecting-ip')?.trim();
  if (!ip || !isIP(ip)) return null;
  const source=createHmac('sha256',secret).update(`registration-source\n${ip}`).digest('hex');
  const expiry=String(Math.floor(Date.now()/1000)+60);
  const signature=createHmac('sha256',secret).update(`registration-proxy\n${source}\n${expiry}`).digest('hex');
  return `v1.${source}.${expiry}.${signature}`;
}
