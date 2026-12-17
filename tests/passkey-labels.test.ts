import {afterEach,expect,it,vi} from 'vitest';
import {signalPasskeyUser} from '../app/lib/account-passkeys';
const details={rpId:'nihiloba.com',userId:'VVNSX3N5bnRoZXRpYw',name:'Francis Mabala',displayName:'Francis Mabala'};
afterEach(()=>vi.unstubAllGlobals());
it('signals the authenticated opaque handle and canonical labels without creating or revoking credentials',async()=>{
 const signalCurrentUserDetails=vi.fn().mockResolvedValue(undefined);
 vi.stubGlobal('window',{PublicKeyCredential:{signalCurrentUserDetails}});
 expect(await signalPasskeyUser(details)).toBe(true);
 expect(signalCurrentUserDetails).toHaveBeenCalledExactlyOnceWith(details);
});
it('keeps unsupported and rejected providers usable',async()=>{
 vi.stubGlobal('window',{});expect(await signalPasskeyUser(details)).toBe(false);
 const signalCurrentUserDetails=vi.fn().mockRejectedValue(new Error('unsupported'));
 vi.stubGlobal('window',{PublicKeyCredential:{signalCurrentUserDetails}});
 expect(await signalPasskeyUser(details)).toBe(false);
 expect(await signalPasskeyUser(null)).toBe(false);
 expect(signalCurrentUserDetails).toHaveBeenCalledTimes(1);
});

import {refreshPersonalPasskeyLabel, PERSONAL_SESSION_EVENT} from '../app/lib/personal-session-browser';
vi.mock('../app/lib/personal-login-browser',()=>({
 personalAuthBusy:async()=>false,loginUnconfirmed:()=>false,LOGIN_EVENT:'login-change',
}));

it.each(['current','changed','different-rp','unsupported','offline'])('refreshes only current Personal credentials after login (%s)',async mode=>{
 const browser=Object.assign(new EventTarget(),{
  location:{hostname:'nihiloba.com'},
  PublicKeyCredential:{signalCurrentUserDetails:mode==='unsupported'?undefined:vi.fn()},
 });
 vi.stubGlobal('window',browser);
 const binding='f'.repeat(64);
 const request=vi.fn().mockResolvedValueOnce(Response.json({binding,user:{display_name:'Not used'}}))
 .mockImplementationOnce(async()=>{
   if(mode==='changed')browser.dispatchEvent(new Event(PERSONAL_SESSION_EVENT));
   if(mode==='offline')throw Error('offline');
   return Response.json({passkey_user:mode==='different-rp'?{...details,rpId:'business.nihiloba.com'}:details});
 });
 vi.stubGlobal('fetch',request);
 await refreshPersonalPasskeyLabel();
 if(mode==='unsupported'){expect(request).not.toHaveBeenCalled();return;}
 expect(request).toHaveBeenNthCalledWith(2,'/api/shida/personal/security/',expect.objectContaining({headers:{'x-shida-session':binding}}));
 const provider=browser.PublicKeyCredential.signalCurrentUserDetails;
 if(mode==='current')expect(provider).toHaveBeenCalledExactlyOnceWith(details);
 else expect(provider).not.toHaveBeenCalled();
});

it('does not resolve deletion or navigate on a restricted session',async()=>{
 const signalCurrentUserDetails=vi.fn(),assign=vi.fn();
 vi.stubGlobal('window',Object.assign(new EventTarget(),{location:{assign,pathname:'/shida/'},PublicKeyCredential:{signalCurrentUserDetails}}));
 const request=vi.fn().mockResolvedValueOnce(Response.json({},{status:409})).mockResolvedValueOnce(Response.json({deletion:true}));
 vi.stubGlobal('fetch',request);
 await refreshPersonalPasskeyLabel();
 expect(request).toHaveBeenCalledTimes(1);
 expect(assign).not.toHaveBeenCalled();
 expect(signalCurrentUserDetails).not.toHaveBeenCalled();
});
