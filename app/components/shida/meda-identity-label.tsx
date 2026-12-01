'use client';
import {useEffect,useState} from 'react';
import Image from 'next/image';
import {onPrivateProfileInvalidation} from './shared-public-profile';
import {SpaceIcon} from './account-space-icon';

export function MedaIdentityLabel({value,fallback,binding,reference}:{value:unknown;fallback:string;binding?:string;reference?:string}){
 const [invalidated,setInvalidated]=useState(false);
 useEffect(()=>binding?onPrivateProfileInvalidation(()=>setInvalidated(true)):undefined,[binding]);
 const profile=!invalidated&&value&&typeof value==='object'&&'display_name' in value?value as {display_name?:unknown;avatar?:{url?:unknown}|null}:null;
 const name=typeof profile?.display_name==='string'&&profile.display_name.trim()?profile.display_name:fallback;
 const raw=reference&&profile?.avatar&&typeof profile.avatar.url==='string'?profile.avatar.url:null;
 const avatar=raw?.startsWith(`/api/meda/listings/${reference}/avatar/`)?raw.replace('/api/meda/','/api/shida/meda/'):null;
 return <span className="shared-profile-identity"><span className="shared-profile-photo" aria-hidden="true"><SpaceIcon name="people"/>{avatar&&<Image src={avatar} alt="" width={48} height={48} unoptimized/>}</span><span className="shared-profile-text"><strong>{name}</strong></span></span>;
}
