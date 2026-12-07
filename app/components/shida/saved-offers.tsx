import {candidateWorkspaceCopy} from '../../lib/candidate-workspace-copy';
import {jobSearchCopy} from '../../lib/job-search-copy';
import {jobOverviewCopy} from '../../lib/job-overview-copy';
import type {JobSearchItem,JobSearchList} from '../../lib/job-search-api';
import {MarketplaceImage} from './marketplace-image';
import {SpaceIcon} from './account-space-icon';

export const savedCopy={
 fr:{unavailable:'Offre indisponible',removed:'Offre retirée de votre liste.',undo:'Annuler',restored:'Offre de nouveau enregistrée.',one:'offre enregistrée',many:'offres enregistrées'},
 en:{unavailable:'Job unavailable',removed:'Job removed from your list.',undo:'Undo',restored:'Job saved again.',one:'saved job',many:'saved jobs'},
 ln:{unavailable:'Offre ezali lisusu te',removed:'Offre elongwe na liste na yo.',undo:'Zongisa',restored:'Offre ebombami lisusu.',one:'offre ebombami',many:'offre ebombami'},
 sw:{unavailable:'Nafasi haipatikani',removed:'Nafasi imeondolewa kwenye orodha yako.',undo:'Tendua',restored:'Nafasi imehifadhiwa tena.',one:'nafasi iliyohifadhiwa',many:'nafasi zilizohifadhiwa'}
};

export function SavedOffers({locale,list,destination,remove,busy}:{locale:keyof typeof jobSearchCopy;list:JobSearchList;destination:(item:JobSearchItem)=>string;remove:(item:JobSearchItem)=>void;busy:boolean}){
 const t=jobSearchCopy[locale],u=jobOverviewCopy[locale];
 if(!list.items.length)return <p>{t.emptySaved}</p>;
 return <div className="workspace-records candidate-application-list">{list.items.map(item=>{
  const accessible=item.available&&!!item.reference;
  const status=item.status==='open'?u.open:item.status==='expired'?t.expired:['closed','archived'].includes(item.status??'')?u.closed:t.unavailable;
  return <article className="workspace-record saved-offer-row" key={item.relation_ref}>
   <span className="workspace-record-icon saved-offer-photo" aria-hidden="true"><MarketplaceImage src={item.logo??null} alt="" fallback={item.employer_name?.trim().slice(0,2).toLocaleUpperCase(locale)||'•'} sizes="44px"/></span>
   <div className="workspace-record-body"><h3>{accessible?<a className="saved-offer-link" href={destination(item)}>{item.name}</a>:savedCopy[locale].unavailable}</h3>
    {accessible&&<><p>{[item.employer_name,item.location].filter(Boolean).join(' · ')}</p>{item.external_redirect&&<p>{candidateWorkspaceCopy[locale].external}</p>}<div className="search-badges">
     {item.origin&&<span>{item.origin==='external'?t.external:u.direct}</span>}<span data-open={item.status==='open'}>{status}</span></div></>}
   </div>
   <div className="workspace-record-actions"><button className="saved-offer-remove" type="button" disabled={busy} aria-label={`${t.remove}: ${item.name||savedCopy[locale].unavailable}`} title={t.remove} onClick={()=>remove(item)}><SpaceIcon name="bookmark"/></button></div>
  </article>;
 })}</div>;
}
