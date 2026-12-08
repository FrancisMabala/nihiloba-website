"use client";
import {useState} from 'react';
import {storefrontCopy} from '../../lib/professional-storefront';
import {ShareIcon} from './services-mobile-controls';
export function ProfessionalShare({locale,path,name,iconOnly=false}:{locale:keyof typeof storefrontCopy;path:string;name:string;iconOnly?:boolean}){
 const [message,setMessage]=useState(''),t=storefrontCopy[locale];
 async function share(){const url=new URL(path,window.location.origin).href;try{if(navigator.share)await navigator.share({title:name,url});else{await navigator.clipboard.writeText(url);setMessage(t.copied);}}catch(error){if(!(error instanceof Error&&error.name==='AbortError'))setMessage(t.failed);}}
 return <div className="professional-share"><button type="button" aria-label={iconOnly?t.share:undefined} onClick={()=>void share()}><ShareIcon/>{!iconOnly&&<> {t.share}</>}</button>{message&&<small role="status">{message}</small>}</div>;
}
