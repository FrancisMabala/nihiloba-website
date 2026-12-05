'use client';
import type {ReactNode} from 'react';
import {refinementCopy} from '../../lib/restaurant-refinement-copy';
import type {Establishment} from '../../lib/restaurant-seller';
import type {RestaurantLocale} from '../../services/shida/restaurants-client';
import {restaurantText} from '../../lib/restaurant-seller-copy';
import './restaurant-refinements.css';

const statusCopy={
 fr:{published:'Publié',unpublished:'Non publié',settings:'Paramètres de l’établissement',preview:'Aperçu privé',share:'Partager la fiche publique',missing:'Avant de publier :'},
 en:{published:'Published',unpublished:'Not published',settings:'Establishment settings',preview:'Private preview',share:'Share public page',missing:'Before publishing:'},
 ln:{published:'Ebimi',unpublished:'Ebimi te',settings:'Mabongisi ya esika',preview:'Botali ya sekele',share:'Kabola lokasa ya bato nyonso',missing:'Liboso ya kobimisa:'},
 sw:{published:'Imechapishwa',unpublished:'Haijachapishwa',settings:'Mipangilio ya eneo',preview:'Hakiki binafsi',share:'Shiriki ukurasa wa umma',missing:'Kabla ya kuchapisha:'},
} as const;

export function RestaurantProfileOverview({selected,locale,photo,onEdit,onPreview,onSettings,onShare,publication}:{selected:Establishment;locale:RestaurantLocale;photo?:ReactNode;onEdit?:()=>void;onPreview?:()=>void;onSettings?:()=>void;onShare?:()=>void;publication:ReactNode}){
 const c=refinementCopy[locale],s=statusCopy[locale],t=(key:string)=>restaurantText(locale,key),p=selected.profile;
 const location=[p.quartier,p.commune,p.city,p.country_code==='CD'?'RDC':null].filter(Boolean).join(' · ');
 const publicPlace=p.address_visibility==='public'?[p.public_address,p.landmark].filter(Boolean).join(' · '):t('broad');
 const modes=p.service_modes?.split(',').map(mode=>mode.trim()).filter(Boolean).join(' · ');
 const published=selected.status==='active';
 return <article className="rst-card rst-profile-overview">
  <div className="rst-profile-heading"><h2>{c.profile}</h2><span className={published?'rst-profile-status is-published':'rst-profile-status'}>{published?s.published:s.unpublished}</span></div>
  <header>{photo}<div className="rst-profile-intro"><h3>{p.name}</h3><p>{p.food_business_type&&t(p.food_business_type)}</p>{p.description&&<p>{p.description}</p>}</div></header>
  <div className="rst-actions rst-profile-actions">{onEdit&&<button type="button" onClick={onEdit}>{c.editProfile}</button>}{onPreview&&<button type="button" onClick={onPreview}>{published?c.preview:s.preview}</button>}{published&&onShare&&<button type="button" onClick={onShare}>{s.share}</button>}</div>
  {!published&&onPreview&&<p className="rst-field-help">{c.privatePreview}</p>}
  <section className="rst-profile-section"><h3>{c.address}</h3><div>{location&&<p>{location}</p>}<p>{publicPlace}</p></div>{onEdit&&<button type="button" onClick={onEdit} aria-label={`${t('edit')} · ${c.address}`}>{t('edit')}</button>}</section>
  <section className="rst-profile-section"><h3>{c.services}</h3><div><p>{modes||c.noServices}</p></div>{onSettings&&<button type="button" onClick={onSettings}>{s.settings}</button>}</section>
  <section className="rst-profile-publication"><h3>{c.publication}</h3>{selected.missing_publication_fields.length>0&&<p>{s.missing} {selected.missing_publication_fields.map(t).join(', ')}</p>}{publication}</section>
 </article>;
}
