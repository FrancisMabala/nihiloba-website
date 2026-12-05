'use client';
import {useEffect,useState} from 'react';
import {request} from '../../lib/restaurant-seller-browser';
import {financeText as text,type FinanceKey} from '../../lib/restaurant-finance-design-copy';
import {formatCompactMoney,moneyCents} from '../../lib/restaurant-finance-display';

type Row={entry_ref:string;kind:string;description:string|null;category?:string|null;declared_occurred_at?:string|null;target_ref?:string|null;amount:string;currency:string;recorded_at:string;method:string|null};
type Props={path:string;binding:string;locale:string;date:string;currency:string;zone?:string|null;reload:number;scope?:'all'|'expenses'|'cash'};
const kinds=['expense','replacement','reversal','recovery'] as const;

function HistoryResults({path,binding,locale,date,currency,zone,query,kind,scope}:{path:string;binding:string;locale:string;date:string;currency:string;zone?:string|null;query:string;kind:string;scope:'all'|'expenses'|'cash'}){
 const [rows,setRows]=useState<Row[]|null>(null),[before,setBefore]=useState(''),[next,setNext]=useState<string|null>(null),[error,setError]=useState(false),[retry,setRetry]=useState(0),[loading,setLoading]=useState(false);
 const t=(key:FinanceKey)=>text(locale,key);
 const formatDate=(value:string)=>new Date(value).toLocaleString(locale==='ln'?'fr':locale,{timeZone:zone??undefined,dateStyle:'medium',timeStyle:'short'});
 useEffect(()=>{let active=true;const timer=setTimeout(()=>{setLoading(true);setError(false);const params=new URLSearchParams({local_date:date,currency,before,limit:'50',scope,search:query,kind:scope==='expenses'?kind:''});void request(`${path}/service/financial/activity?${params}`,{},binding).then(result=>{if(!active)return;const page=result as {items:Row[];next_before:string|null};setRows(old=>before?[...(old??[]),...page.items]:page.items);setNext(page.next_before);}).catch(()=>{if(active)setError(true);}).finally(()=>{if(active)setLoading(false);});},0);return()=>{active=false;clearTimeout(timer);};},[path,binding,date,currency,before,query,kind,scope,retry]);
 return <>
 {rows?.map(row=><article key={row.entry_ref}><div><strong>{t(row.kind==='refund'?'refundOperation':row.kind as FinanceKey)}{row.description&&row.description!==row.category?` · ${row.description}`:''}</strong><small>{row.category&&<>{t('reasonLabel')}: {row.category} · </>}{t('recordedDate')}: {formatDate(row.recorded_at)}{row.method?` · ${row.method}`:''}</small>{row.declared_occurred_at&&<small>{t('expenseDate')}: {formatDate(row.declared_occurred_at)}</small>}{scope!=='cash'&&row.target_ref&&<small>{row.target_ref}</small>}</div><b data-negative={moneyCents(row.amount)<BigInt(0)}>{moneyCents(row.amount)>=BigInt(0)?'+ ':''}{formatCompactMoney(row.amount,locale)} {row.currency}</b></article>)}
 {error?<p role="alert">{t('error')} <button onClick={()=>{setBefore('');setRetry(n=>n+1);}}>{t('retry')}</button></p>:rows===null?<p role="status">{t('loading')}</p>:rows.length===0?<p>{t('none')}</p>:null}{next&&<button disabled={loading} onClick={()=>setBefore(next)}>{t('more')}</button>}
 </>;
}

export function RestaurantFinanceHistory({path,binding,locale,date,currency,zone,reload,scope='expenses'}:Props){
 const [search,setSearch]=useState(''),[query,setQuery]=useState(''),[kind,setKind]=useState('');
 const t=(key:FinanceKey)=>text(locale,key);
 const resultKey=JSON.stringify([date,currency,query,kind,reload,scope]);
 return <section className="rst-finance-recent rst-expense-history"><h3>{t('history')}</h3>
 <div className="rst-expense-history-filters"><form onSubmit={event=>{event.preventDefault();setQuery(search.trim());}}><label>{scope==='expenses'?t('searchExpenses'):t('searchOperations')}<input type="search" value={search} maxLength={64} onChange={event=>setSearch(event.target.value)}/></label><button>{t('searchAction')}</button></form>{scope==='expenses'&&<label>{t('operationType')}<select value={kind} onChange={event=>setKind(event.target.value)}><option value="">{t('all')}</option>{kinds.map(value=><option key={value} value={value}>{t(value)}</option>)}</select></label>}</div>
 <HistoryResults key={resultKey} path={path} binding={binding} locale={locale} date={date} currency={currency} zone={zone} query={query} kind={kind} scope={scope}/>
 </section>;
}
