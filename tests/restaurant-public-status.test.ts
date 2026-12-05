import {beforeEach,describe,expect,it,vi} from 'vitest';

const publicRead=vi.hoisted(()=>vi.fn());
vi.mock('../app/services/shida/public-client',async importOriginal=>{
 const original=await importOriginal<typeof import('../app/services/shida/public-client')>();
 return {...original,request:publicRead};
});

import {ShidaApiError} from '../app/services/shida/public-client';
import {GET} from '../app/api/shida/restaurant-public-status/[establishment]/route';

const params=(establishment:string)=>({params:Promise.resolve({establishment})});

describe('restaurant public availability',()=>{
 beforeEach(()=>publicRead.mockReset());
 it('checks the public projection without using the seller status',async()=>{
  publicRead.mockResolvedValueOnce({public_ref:'RST_test',name:'Public restaurant',location:{},hours:{status:'unknown',basis:'unknown'}});
  const response=await GET(new Request('https://nihiloba.test/status'),params('RST_test'));
  expect(response.status).toBe(200);expect(await response.json()).toEqual({available:true});expect(publicRead).toHaveBeenCalledWith('/api/public/shida/restaurants/RST_test',false,undefined,'public');
 });
 it('returns only a safe public logo for the printable share card',async()=>{
  publicRead.mockResolvedValueOnce({public_ref:'RST_test',name:'Public restaurant',logo:{url:'https://res.cloudinary.com/dbrxpvmzp/image/upload/logo.png',alt:'Public logo'},location:{},hours:{status:'unknown',basis:'unknown'},private_address:'Never share'});
  const response=await GET(new Request('https://nihiloba.test/status'),params('RST_test'));
  expect(await response.json()).toEqual({available:true,logo_url:'https://res.cloudinary.com/dbrxpvmzp/image/upload/logo.png'});
 });
 it('separates a missing public page from a failed check',async()=>{
  publicRead.mockRejectedValueOnce(new ShidaApiError('not-found',404)).mockRejectedValueOnce(new ShidaApiError('unavailable',503));
  const missing=await GET(new Request('https://nihiloba.test/status'),params('RST_test'));
  expect(await missing.json()).toEqual({available:false});
  const failed=await GET(new Request('https://nihiloba.test/status'),params('RST_test'));
  expect(failed.status).toBe(503);expect(await failed.json()).toEqual({error:'unavailable'});
 });
 it('rejects malformed references without a backend request',async()=>{
  const response=await GET(new Request('https://nihiloba.test/status'),params('../private'));
  expect(response.status).toBe(400);expect(publicRead).not.toHaveBeenCalled();
 });
 it('does not trust an unrelated or malformed successful response',async()=>{
  publicRead.mockResolvedValueOnce({public_ref:'RST_other',name:'Other',location:{},hours:{status:'unknown',basis:'unknown'}}).mockResolvedValueOnce({public_ref:'RST_test'});
  for(let i=0;i<2;i++){const response=await GET(new Request('https://nihiloba.test/status'),params('RST_test'));expect(response.status).toBe(503);}
 });
});
