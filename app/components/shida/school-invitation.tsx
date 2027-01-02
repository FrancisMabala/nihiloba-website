'use client';
import {useEffect,useRef,useState} from 'react';
import type {MarketplaceLocale} from './marketplace-account-copy';
import {proposal} from '../../lib/school-invitation';

const words={
 title:['Invitation d’une école','School invitation','Libyangi ya eteyelo','Mwaliko wa shule'],
 read:['Vérifier mes invitations','Check my invitations','Talá mabyangi na ngai','Angalia mialiko yangu'],
 hide:['Fermer','Close','Kangá','Funga'],
 empty:['Aucune invitation en attente.','No pending invitation.','Libyangi ezali te.','Hakuna mwaliko unaosubiri.'],
 accept:['Accepter le brouillon','Accept draft','Ndimá mokanda','Kubali rasimu'],
 decline:['Refuser','Decline','Boyá','Kataa'],
 confirm:['Confirmer','Confirm','Ndimisá','Thibitisha'],
 back:['Retour','Back','Zongá','Rudi'],
 next:['Le brouillon sera effacé. Pour ouvrir l’école, prouvez votre mandat et ajoutez votre propre clé d’accès dans SHIDA Business. Un autre agent vérifiera le dossier.',
 'The draft will be erased. To open the school, verify your authority and add your own passkey in SHIDA Business. A different agent will review the application.',
 'Mokanda ekolongwa. Mpo na kofungola eteyelo, lakisá ndingisa na yo mpe bakisá fungola na yo na SHIDA Business. Mosali mosusu akotala dosye.',
 'Rasimu itafutwa. Ili kufungua shule, thibitisha mamlaka yako na uongeze ufunguo wako wa kuingia katika SHIDA Business. Afisa mwingine atakagua ombi.'],
 accepted:['Brouillon accepté. Aucune école créée.','Draft accepted. No school created.','Ondimi mokanda. Eteyelo esalemi te.','Rasimu imekubaliwa. Shule haijaundwa.'],
 declined:['Invitation refusée.','Invitation declined.','Oboyi libyangi.','Mwaliko umekataliwa.'],
 error:['Invitation indisponible. Vérifiez votre compte et réessayez.','Invitation unavailable. Check your account and retry.','Libyangi ezali te. Talá konti na yo mpe meká lisusu.','Mwaliko haupatikani. Angalia akaunti yako na ujaribu tena.'],
 public:['Publique','Public','Ya Leta','Ya umma'],private:['Privée','Private','Ya moto','Binafsi'],
 conventionne:['Conventionnée','Under agreement','Na boyokani','Yenye mkataba'],
 non_conventionne:['Non conventionnée','Without agreement','Na boyokani te','Isiyo na mkataba'],
 kindergarten:['Maternelle','Kindergarten','Eteyelo ya bana mike','Chekechea'],
 primary:['Primaire','Primary','Ebandeli','Msingi'],secondary:['Secondaire','Secondary','Sekondɛrɛ','Sekondari'],
 technical:['Technique','Technical','Tekiniki','Ufundi'],
 expiry:['Expire le','Expires','Ekosila','Mwisho']
};
export function SchoolInvitation({binding,locale}:{binding:string;locale:MarketplaceLocale}){
 const t=(key:keyof typeof words)=>words[key][{fr:0,en:1,ln:2,sw:3}[locale]];
 const [draft,setDraft]=useState<ReturnType<typeof proposal>>(null);
 const [choice,choose]=useState<boolean|null>(null);
 const [message,setMessage]=useState<'empty'|'accepted'|'declined'|'error'|null>(null);
 const [busy,setBusy]=useState(false);
 const flight=useRef<AbortController|null>(null);
 function close(){
   flight.current?.abort();flight.current=null;setBusy(false);setDraft(null);choose(null);setMessage(null);
 }
 useEffect(()=>{
   function hide(){if(document.hidden)close();}
   window.addEventListener('pagehide',close);
   document.addEventListener('visibilitychange',hide);
   return ()=>{flight.current?.abort();window.removeEventListener('pagehide',close);document.removeEventListener('visibilitychange',hide);};
 },[]);
 useEffect(()=>{
   if(!draft)return;
   const timer=setTimeout(close,Math.min(60000,Math.max(0,Date.parse(draft.expires_at)-Date.now())));
   return ()=>clearTimeout(timer);
 },[draft]);
 async function check(accepted?:boolean){
   if(flight.current||!binding||accepted!==undefined&&!draft)return;
   const controller=new AbortController();flight.current=controller;setBusy(true);setMessage(null);
   try{
     const response=await fetch('/api/shida/personal/school-invitation/',{
       method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',
       headers:{'Content-Type':'application/json','X-Shida-Session':binding},
       body:JSON.stringify(accepted===undefined?{action:'inspect'}:{accepted,invitation_ref:draft?.invitation_ref,revision:draft?.revision}),
       signal:AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])});
     if(!response.ok)throw Error();
     const data=await response.json();
     if(controller.signal.aborted)return;
     if(accepted===undefined){
       const value=proposal(data);setDraft(value);if(!value)setMessage('empty');
     }else{
       const status=accepted?'accepted':'declined';
       if(data?.status!==status)throw Error();
       setDraft(null);choose(null);setMessage(status);
     }
   }catch{if(!controller.signal.aborted){setDraft(null);choose(null);setMessage('error');}}
   finally{if(flight.current===controller){flight.current=null;setBusy(false);}}
 }
 return <section className="space-security" aria-label={t('title')}>
   <h3>{t('title')}</h3>
   {!draft&&<button type="button" disabled={busy} onClick={()=>void check()}>{t('read')}</button>}
   {message&&<p role="status">{t(message)}</p>}
   {draft&&<>
     <strong style={{overflowWrap:'anywhere'}}>{draft.name}</strong>
     <p>{t(draft.institution_type)}{draft.public_management&&' · '+t(draft.public_management)}</p>
     <p>{draft.offered_levels.map(t).join(' · ')}</p>
     <p>{t('expiry')} {new Date(draft.expires_at).toLocaleString(locale)}</p>
     <p>{t('next')}</p>
     <div style={{display:'flex',flexWrap:'wrap',gap:12}}>
       {choice===null?<><button type="button" onClick={()=>choose(true)}>{t('accept')}</button>
         <button type="button" onClick={()=>choose(false)}>{t('decline')}</button></>:
         <><button type="button" disabled={busy} onClick={()=>void check(choice)}>{t('confirm')} · {t(choice?'accept':'decline')}</button>
         <button type="button" disabled={busy} onClick={()=>choose(null)}>{t('back')}</button></>}
       <button type="button" onClick={close}>{t('hide')}</button>
     </div>
   </>}
   {message==='accepted'&&<p>{t('next')}</p>}
 </section>;
}
