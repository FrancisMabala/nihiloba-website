export const channels=['whatsapp','phone','email'] as const;
export type ContactChannel=typeof channels[number];
export type ContactOptions={channels:ContactChannel[];revision:string};
export function validChannels(value:unknown):value is ContactChannel[]{
 return Array.isArray(value)&&value.length>0&&value.length<=channels.length&&
  new Set(value).size===value.length&&value.every(channel=>channels.includes(channel));
}
export function validContact(value:unknown):value is ContactOptions{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const row=value as Record<string,unknown>;
 return Object.keys(row).length===2&&validChannels(row.channels)&&typeof row.revision==='string'&&/^[a-f0-9]{64}$/.test(row.revision);
}
export const contactText={
 fr:{title:'Contact direct (facultatif)',purpose:'peut me contacter uniquement au sujet de cette candidature.',note:'Les canaux cochés partageront votre numéro WhatsApp vérifié ou votre e-mail de connexion SHIDA. Vous pouvez postuler sans les cocher et retirer votre accord dans la candidature.',phone:'Téléphone',email:'E-mail',revoke:'Retirer mon accord',done:'Accord retiré pour cette candidature.'},
 en:{title:'Direct contact (optional)',purpose:'may contact me only about this application.',note:'Selected channels share your verified WhatsApp number or SHIDA sign-in email. You can apply without selecting any and withdraw consent in the application.',phone:'Phone',email:'Email',revoke:'Withdraw contact consent',done:'Contact consent withdrawn for this application.'},
 ln:{title:'Kontakte ngai mbala moko (na bolingi)',purpose:'akoki kobenga ngai kaka mpo na bosɛngi oyo.',note:'Baponami bakozwa nimero ya WhatsApp to e-mail ya bokɔti SHIDA na yo ndenge oponi. Okoki kotinda bosɛngi ata soki oponi eloko te. Okoki kolongola ndingisa na bosɛngi na yo. Nsango ya SHIDA ekotikala.',phone:'Telefone',email:'E-mail',revoke:'Longolá ndingisa na ngai',done:'Ndingisa elongwe mpo na bosɛngi oyo.'},
 sw:{title:'Mawasiliano ya moja kwa moja (si lazima)',purpose:'anaweza kuwasiliana nami kuhusu ombi hili pekee.',note:'Njia ulizochagua zitashiriki nambari yako ya WhatsApp iliyothibitishwa au barua pepe ya kuingia SHIDA. Unaweza kutuma ombi bila kuchagua njia yoyote na kuondoa idhini kwenye ombi lako. Ujumbe wa SHIDA utaendelea kupatikana.',phone:'Simu',email:'Barua pepe',revoke:'Ondoa idhini yangu',done:'Idhini ya mawasiliano imeondolewa kwa ombi hili.'},
} as const;
