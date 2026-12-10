import {RecordActions} from './record-actions';
import {personalSpaceMobileCopy} from '../../lib/personal-space-mobile-copy';
import {SpaceIcon} from './account-space-icon';
import {MarketplaceImage} from './marketplace-image';
import {employerCopy} from '../../lib/employer-page-copy';
import {jobSearchCopy} from '../../lib/job-search-copy';
import {jobOverviewCopy} from '../../lib/job-overview-copy';
import type {JobSearchItem,JobSearchList} from '../../lib/job-search-api';

export const followListCopy={
 fr:{one:'offre ouverte',many:'offres ouvertes',none:'Aucune offre ouverte',removed:'Vous ne suivez plus {name}.',countOne:'entreprise suivie',countMany:'entreprises suivies'},
 en:{one:'open vacancy',many:'open vacancies',none:'No open vacancies',removed:'You no longer follow {name}.',countOne:'followed company',countMany:'followed companies'},
 ln:{one:'mosala ya polele',many:'misala ya polele',none:'Mosala ya polele ezali te',removed:'Otiki kolanda {name}.',countOne:'entreprise oyo ozali kolanda',countMany:'baentreprise oyo ozali kolanda'},
 sw:{one:'nafasi wazi',many:'nafasi wazi',none:'Hakuna nafasi wazi',removed:'Hufuati tena {name}.',countOne:'kampuni unayoifuata',countMany:'kampuni unazozifuata'}
};
export function FollowedEmployers({locale,list,destination,remove,busy,retry}:{locale:keyof typeof jobSearchCopy;list:JobSearchList;destination:(item:JobSearchItem)=>string;remove:(item:JobSearchItem)=>void;busy:boolean;retry:()=>void}){
 const t=jobSearchCopy[locale],c=followListCopy[locale],owner=employerCopy[locale],u=jobOverviewCopy[locale];
 if(!list.items.length)return <p>{t.emptyFollowing}</p>;
 return <div className="workspace-records candidate-application-list followed-companies">{list.items.map(item=>{
  const href=item.available&&item.reference?destination(item):null,n=item.open_job_count;
  return <article key={item.relation_ref} className="workspace-record">
   <span className="workspace-record-icon follow-tile" aria-hidden="true"><MarketplaceImage src={item.logo??null} sizes="48px" alt="" fallback={Array.from(item.name?.trim()||'')[0]?.toLocaleUpperCase(locale)||'•'}/></span>
   <div className="workspace-record-body"><h3>{item.name||t.unavailable}</h3>
    {item.management_status&&<p>{item.management_status==='managed'?personalSpaceMobileCopy[locale].managed:owner.created}</p>}
    {href&&typeof n==='number'&&(n===0?<p>{c.none}</p>:<a className="workspace-inline-link" href={href+(item.kind==='company'&&!item.employer_ref?(href.includes('?')?'&':'?')+'view=jobs':'')+'#vacancies'}><SpaceIcon name="management"/>{new Intl.NumberFormat(locale).format(n)} {n===1?c.one:c.many}</a>)}
    {href&&item.metadata_error&&<div role="alert">{t.error} <button onClick={retry}>{t.retry}</button></div>}
   </div>{href&&<a href={href} className="followed-company-link" aria-label={`${u.view}: ${item.name}`}><span className="sr-only">{u.view}</span></a>}<RecordActions locale={locale} name={item.name||t.unavailable}><button type="button" disabled={busy} onClick={()=>remove(item)}>{t.unfollow}</button></RecordActions>
  </article>;
 })}</div>;
}
