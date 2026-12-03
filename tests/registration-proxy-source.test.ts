import {createHmac} from 'node:crypto';
import {expect,it} from 'vitest';
import {registrationProxySource} from '../app/lib/registration/source-proxy';

const secret='synthetic-registration-proxy-secret-32-bytes';
const request=(headers:Record<string,string>)=>new Request('https://nihiloba.com/api/shida/personal/auth/whatsapp/registration/',{headers});

it('signs the edge supplied visitor address without forwarding it',()=>{
  const first=registrationProxySource(request({'cf-connecting-ip':'203.0.113.1','x-forwarded-for':'198.51.100.10'}),secret)!;
  const second=registrationProxySource(request({'cf-connecting-ip':'203.0.113.2','x-forwarded-for':'198.51.100.10'}),secret)!;
  expect(first).not.toBe(second);
  const [,source,expiry,signature]=first.split('.');
  expect(source).toBe(createHmac('sha256',secret).update('registration-source\n203.0.113.1').digest('hex'));
  expect(signature).toBe(createHmac('sha256',secret).update(`registration-proxy\n${source}\n${expiry}`).digest('hex'));
  expect(first).not.toContain('203.0.113.1');
});

it('does not trust an unverified forwarded chain or malformed edge value',()=>{
  expect(registrationProxySource(request({'x-forwarded-for':'203.0.113.1'}),secret)).toBeNull();
  expect(registrationProxySource(request({'cf-connecting-ip':'attacker','x-forwarded-for':'203.0.113.1'}),secret)).toBeNull();
  expect(registrationProxySource(request({'cf-connecting-ip':'203.0.113.1'}),'short')).toBeNull();
});
