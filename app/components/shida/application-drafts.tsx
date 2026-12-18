'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {jobSearchRequest,JobSearchError} from '../../lib/job-search-api';
import {jobSearchCopy} from '../../lib/job-search-copy';

const labels={
 fr:['Candidatures en brouillon','Reprendre','Impossible de charger les brouillons.'],
 en:['Application drafts','Resume','Unable to load application drafts.'],
 ln:['Bosɛngi ya mosala oyo esili te','Koba','Tokoki te kofungola bosɛngi oyo esili te.'],
 sw:['Rasimu za maombi','Endelea','Rasimu za maombi hazikupakiwa.'],
} as const;
type Page={items:{reference:string;title:string}[];page:number;has_more:boolean};
type Props={children?:ReactNode;binding:string;locale:keyof typeof labels;unauthorized:()=>void};

export function ApplicationDrafts({binding,locale,unauthorized,children}:Props){
 const [title,resume,failure]=labels[locale],t=jobSearchCopy[locale];
 const [page,setPage]=useState(1),[attempt,retry]=useState(0);
 const [data,setData]=useState<Page|null>(null),[failed,setFailed]=useState(false);
 const onUnauthorized=useRef(unauthorized);
 useEffect(()=>{onUnauthorized.current=unauthorized;},[unauthorized]);
 useEffect(()=>{
  let active=true;
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),15000);
  jobSearchRequest<Page>(binding,locale,'application-drafts?page='+page,'GET',undefined,controller.signal).then(result=>{
   if(!active)return;
   if(!Array.isArray(result?.items)||result.page!==page)throw Error();
   setData(result);
  }).catch(error=>{
   if(!active)return;
   if(error instanceof JobSearchError&&error.status===401)onUnauthorized.current();
   else setFailed(true);
  }).finally(()=>clearTimeout(timeout));
  return()=>{active=false;clearTimeout(timeout);controller.abort();};
 },[binding,locale,page,attempt]);
 function load(next:number){setFailed(false);setData(null);setPage(next);retry(n=>n+1);}
 if(data&&!data.items.length&&page===1&&!data.has_more)return children??null;
 return <section id="application-drafts" className="search-panel application-drafts" aria-label={title}>
  <h3>{title}</h3>
  {failed?<p role="alert">{failure} <button type="button" onClick={()=>load(page)}>{t.retry}</button></p>:!data?<p role="status">{t.loading}</p>:<>
   {data.items.map(item=><a className="search-row search-row-link" key={item.reference} href={`${locale==='en'?'':'/'+locale}/shida/space?view=job-search&section=apply&kind=apply&offer=${encodeURIComponent(item.reference)}`}>
     <span>{item.title}</span><strong>{resume}</strong>
   </a>)}
   {(page>1||data.has_more)&&<nav aria-label={title}>
    {page>1&&<button type="button" onClick={()=>load(page-1)}>{t.previous}</button>}
    {data.has_more&&page<10000&&<button type="button" onClick={()=>load(page+1)}>{t.next}</button>}
   </nav>}
  </>}
 </section>;
}
