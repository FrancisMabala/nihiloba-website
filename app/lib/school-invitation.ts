import {record} from './children-access';
const levels=['kindergarten','primary','secondary','technical'] as const;
const validKey=(v:Record<string,unknown>)=>typeof v.invitation_ref==='string'&&/^SSI_[a-f0-9]{32}$/.test(v.invitation_ref)&&
  typeof v.revision==='number'&&Number.isSafeInteger(v.revision)&&v.revision>0;
export function proposal(value:unknown){
  if(!record(value))throw Error();
  const v=value.invitation;
  if(v===null)return null;
  if(!record(v)||!validKey(v)||typeof v.name!=='string'||!v.name.trim()||v.name.length>120||/\p{C}/u.test(v.name)||
    typeof v.expires_at!=='string'||!(Date.parse(v.expires_at)>Date.now())||
    !(v.institution_type==='private'&&v.public_management===null||
      v.institution_type==='public'&&(v.public_management==='conventionne'||v.public_management==='non_conventionne')))throw Error();
  const list=v.offered_levels;
  const offered=levels.filter(level=>Array.isArray(list)&&list.includes(level));
  if(!Array.isArray(list)||!offered.length||offered.length!==list.length)throw Error();
  return {invitation_ref:v.invitation_ref as string,revision:v.revision as number,name:v.name,expires_at:v.expires_at,
    institution_type:v.institution_type as 'private'|'public',public_management:v.public_management as 'conventionne'|'non_conventionne'|null,offered_levels:offered};
}
export function schoolDecision(v:Record<string,unknown>){
  if(Object.keys(v).length===1&&v.action==='inspect')return null;
  if(Object.keys(v).length!==3||!validKey(v)||typeof v.accepted!=='boolean')throw Error();
  return {invitation_ref:v.invitation_ref,revision:v.revision,accepted:v.accepted};
}
