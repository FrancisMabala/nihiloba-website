'use client';
import type {FormEvent,ReactNode} from 'react';

const currencyHelp={en:'Choose a currency for price sorting or filtering.',fr:'Choisissez une devise pour trier ou filtrer par prix.',ln:'Pona mbongo mpo na kobongisa to kopona ntalo.',sw:'Chagua sarafu kupanga au kuchuja kwa bei.'};

export function WenzeCatalogForm({locale,children}:{locale:keyof typeof currencyHelp;children:ReactNode}){
 function submit(event:FormEvent<HTMLFormElement>){
  const form=event.currentTarget,fields=new FormData(form);
  const sort=String(fields.get('sort')??''),currency=String(fields.get('currency')??'');
  if(currency||!(['price_asc','price_desc'].includes(sort)||fields.get('min_price')||fields.get('max_price')))return;
  event.preventDefault();
  const input=form.elements.namedItem('currency');
  if(!(input instanceof HTMLSelectElement))return;
  input.closest('details')?.setAttribute('open','');
  input.setCustomValidity(currencyHelp[locale]);input.reportValidity();input.focus();
 }
 return <form className="marketplace-filters wzp-filters mp-search" onSubmit={submit} onChange={event=>{
  if(event.target instanceof HTMLSelectElement&&event.target.name==='currency')event.target.setCustomValidity('');
 }}>{children}</form>;
}
