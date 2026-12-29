'use client';
import {SpaceIcon} from '../shida/account-space-icon';
import {useState,type ReactNode} from 'react';
import {discoveryCopy,type DiscoveryLocale} from '../../lib/discovery-copy';

export function MarketDirectory({locale,children}:{locale:DiscoveryLocale;children:ReactNode}){
 const [expanded,setExpanded]=useState(false);
 const title={en:'Our marketplaces',fr:'Nos marchés',ln:'Bazando na biso',sw:'Masoko yetu'}[locale];
 const less={en:'Show less',fr:'Réduire',ln:'Lakisa moke',sw:'Onyesha machache'}[locale];
 return <section id="explore" aria-labelledby="discovery-markets" data-expanded={expanded}>
   <div className="directory-heading">
     <h2 id="discovery-markets">{title}</h2>
     <button type="button" aria-controls="market-directory" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
       {expanded?less:discoveryCopy[locale].all}
     </button>
   </div>
   <div id="market-directory">{children}</div>
 </section>;
}

export function HomeCity(){
 return <div id="welcome-city"><button type="button" onClick={()=>{
   const input=document.querySelector<HTMLInputElement>('#home-city');
   input?.focus();input?.select();
 }}><SpaceIcon name="pin"/><span/></button></div>;
}
