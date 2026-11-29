'use client';

import {useEffect, useState} from 'react';
import type {WenzeLocale} from '../../lib/wenze-copy';

const copy: Record<WenzeLocale, {title:string;message:string;warning:string;understood:string;reminder:string;external:string}> = {
 en:{title:'Keep your conversations on SHIDA',message:'For your safety, use SHIDA conversations or our official WhatsApp assistant. Your messages stay linked to this transaction and may be reviewed by our team if you report a problem, in accordance with our privacy policy.',warning:'Conversations outside these channels are not recorded by SHIDA and cannot be verified directly by our team.',understood:'I understand',reminder:'Conversation safety',external:'For your safety, continue on SHIDA or through our official WhatsApp assistant. Agreements made outside these channels may be difficult to verify if a problem occurs.'},
 fr:{title:'Gardez vos échanges sur SHIDA',message:'Pour votre sécurité, privilégiez les conversations sur SHIDA ou via notre assistant WhatsApp officiel. Vos échanges restent associés à votre transaction et peuvent être consultés par notre équipe en cas de signalement, conformément à notre politique de confidentialité.',warning:'Les échanges effectués en dehors de ces canaux ne sont pas enregistrés par SHIDA et ne peuvent pas être vérifiés directement par notre équipe.',understood:'J’ai compris',reminder:'Sécurité des échanges',external:'Pour votre sécurité, poursuivez vos échanges sur SHIDA ou via notre assistant WhatsApp officiel. Les accords conclus en dehors de ces canaux peuvent être difficiles à vérifier en cas de problème.'},
 ln:{title:'Bobatelá masolo na SHIDA',message:'Mpo na kobatela yo, salelá masolo ya SHIDA to mosungi na biso ya WhatsApp. Masolo na yo ekangami na mombongo oyo mpe ekoki kotalama na ekipi na biso soki opesi lapolo, kolanda mibeko na biso ya kobatela makambo ya moto.',warning:'SHIDA ebombaka te masolo oyo esalemi libanda ya banzela oyo mpe ekoki kotala yango mbala moko te.',understood:'Nasosoli',reminder:'Bobateli ya masolo',external:'Mpo na kobatela yo, kobá kosolola na SHIDA to na mosungi na biso ya WhatsApp. Boyokani ya libanda ekoki kozala mpasi mpo na kotala soki mokakatano ebimi.'},
 sw:{title:'Weka mazungumzo yako kwenye SHIDA',message:'Kwa usalama wako, tumia mazungumzo ya SHIDA au msaidizi wetu rasmi wa WhatsApp. Ujumbe wako unabaki kuhusishwa na muamala huu na unaweza kukaguliwa na timu yetu ukiripoti tatizo, kwa mujibu wa sera yetu ya faragha.',warning:'Mazungumzo nje ya njia hizi hayarekodiwi na SHIDA na hayawezi kuthibitishwa moja kwa moja na timu yetu.',understood:'Nimeelewa',reminder:'Usalama wa mazungumzo',external:'Kwa usalama wako, endelea kwenye SHIDA au kupitia msaidizi wetu rasmi wa WhatsApp. Makubaliano nje ya njia hizi yanaweza kuwa magumu kuthibitisha tatizo linapotokea.'},
};

const externalLink = /(?:wa\.me\/|api\.whatsapp\.com\/|chat\.whatsapp\.com\/|t\.me\/|telegram\.me\/|signal\.me\/)/i;
const externalRequest = /(?:outside\s+shida|hors\s+de\s+shida|libanda\s+ya\s+shida|nje\s+ya\s+shida)/i;
export function mentionsExternalConversation(body:string):boolean {
 return externalLink.test(body) || externalRequest.test(body);
}

export function WenzeConversationSafety({locale,threadRef,body}:{locale:WenzeLocale;threadRef:string;body:string}){
 const [acknowledged,setAcknowledged]=useState<boolean|null>(null);
 const [expanded,setExpanded]=useState(false);
 const t=copy[locale];
 useEffect(()=>{
  let active=true;
  const key=`shida-conversation-safety-v1:${threadRef}`;
  queueMicrotask(()=>{
   if(!active)return;
   try{setAcknowledged(sessionStorage.getItem(key)==='1');}catch{setAcknowledged(false);}
  });
  return()=>{active=false;};
 },[threadRef]);
 function dismiss(){
  try{sessionStorage.setItem(`shida-conversation-safety-v1:${threadRef}`,'1');}catch{}
  setAcknowledged(true);setExpanded(false);
 }
 if(acknowledged===null)return null;
 return <aside className="wzc-safety" aria-label={t.title}>
  {acknowledged&&!expanded?<button className="wzc-safety-reminder" type="button" onClick={()=>setExpanded(true)}>♢ {t.reminder}</button>:<div className="wzc-safety-notice">
   <h3>{t.title}</h3><p>{t.message}</p><p>{t.warning}</p>
   <button type="button" onClick={dismiss}>{t.understood}</button>
  </div>}
  {mentionsExternalConversation(body)&&<p className="wzc-safety-external" role="status">{t.external}</p>}
 </aside>;
}
