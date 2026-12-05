'use client';
import {useEffect,useRef,useState} from 'react';
import {request} from '../../lib/restaurant-seller-browser';
import {financeText as text} from '../../lib/restaurant-finance-design-copy';
import {formatCompactMoney} from '../../lib/restaurant-finance-display';
import {RestaurantMoney} from './restaurant-money';
import {RestaurantPosDialog} from './restaurant-pos-dialog';
import {restaurantOrderLabel,type NumberedOrder} from '../../lib/restaurant-order-number';
import {leaveWork} from '../../lib/work-navigation';
type Row={orders?:(NumberedOrder&{submitted_at:string})[];group_ref:string;created_at:string;invoice_state:'open'|'checkout'|'closed';payment_status:'due'|'paid'|'refund'|'empty';currency:string;chargeable:string;balance_due:string;refund_owed:string;net_allocated?:string};
const invoiceCopy={
 scope:{en:'All dates · including older unpaid orders',fr:'Toutes les dates · y compris les anciennes commandes impayées',ln:'Badati nyonso · ata ba commande ya kala oyo efutami te',sw:'Tarehe zote · hata oda za zamani ambazo hazijalipwa'},
 due:{en:'To collect',fr:'À encaisser',ln:'Ya kozwa mbongo',sw:'Za kukusanya'},
 paid:{en:'Paid',fr:'Payé',ln:'Efutami',sw:'Imelipwa'},
 refund:{en:'To refund',fr:'À rembourser',ln:'Ya kozongisa',sw:'Za kurejesha'},
 noCharge:{en:'No charge',fr:'Sans montant à régler',ln:'Mbongo ya kofuta te',sw:'Hakuna malipo'},
 reference:{en:'Full reference',fr:'Référence complète',ln:'Référence mobimba',sw:'Rejea kamili'},
 currency:{en:'Currency',fr:'Devise',ln:'Lolenge ya mbongo',sw:'Sarafu'},
};
export function RestaurantInvoices({path,binding,locale,currency:initialCurrency,initial='due',zone,onChanged}:{path:string;binding:string;locale:'en'|'fr'|'ln'|'sw';currency:string;initial?:string;zone?:string|null;onChanged?:()=>void}){
 const scroll=useRef(0),ownedEntry=useRef(false),paymentBlocked=useRef(false),selectedRef=useRef('');
 const [paymentBusy,setPaymentBusy]=useState(false),[copyMessage,setCopyMessage]=useState('');
 function paymentState(value:boolean){paymentBlocked.current=value;setPaymentBusy(value);}
 const [currency,setCurrency]=useState(initialCurrency);
 const t=(key:Parameters<typeof text>[1])=>text(locale,key);
 const [filter,setFilter]=useState(initial),[search,setSearch]=useState(''),[query,setQuery]=useState(''),[before,setBefore]=useState(''),[data,setData]=useState<{items:Row[];next_before:string|null}|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(false),[selected,setSelected]=useState(''),[reload,setReload]=useState(0);
 useEffect(()=>{let active=true;const timer=setTimeout(()=>{setLoading(true);setError(false);const params=new URLSearchParams({status:filter,currency,search:query,before,limit:'20'});void request(`${path}/service/financial/invoices?${params}`,{},binding).then(value=>{if(active){setData(value as typeof data);setLoading(false);}}).catch(()=>{if(active){setError(true);setLoading(false);}});},0);return()=>{clearTimeout(timer);active=false;};},[path,binding,filter,currency,query,before,reload]);
 useEffect(()=>{const sync=()=>{if(paymentBlocked.current&&selectedRef.current){const url=new URL(location.href);url.searchParams.set('bill',selectedRef.current);history.pushState({...history.state,restaurantBill:true},'',url);return;}const value=new URLSearchParams(location.search).get('bill')??'';selectedRef.current=/^RSG_[A-Za-z0-9_-]+$/.test(value)?value:'';setSelected(selectedRef.current);};sync();window.addEventListener('popstate',sync);return()=>window.removeEventListener('popstate',sync);},[path]);
 function open(ref:string){setCopyMessage('');scroll.current=window.scrollY;const url=new URL(location.href);url.searchParams.set('bill',ref);history.pushState({...history.state,restaurantBill:true},'',url);ownedEntry.current=true;selectedRef.current=ref;setSelected(ref);}
 async function close(){if(paymentBlocked.current||!await leaveWork())return;if(ownedEntry.current){ownedEntry.current=false;history.back();}else{const url=new URL(location.href);url.searchParams.delete('bill');history.replaceState(history.state,'',url);selectedRef.current='';setSelected('');}requestAnimationFrame(()=>window.scrollTo({top:scroll.current}));}
 const changed=()=>{setReload(n=>n+1);onChanged?.();};
 const title=(row:Row)=>row.orders?.length===1?restaurantOrderLabel(row.orders[0],locale):row.orders?.length?row.orders.map(order=>restaurantOrderLabel(order,locale)).join(', '):row.group_ref;
 const amount=(row:Row)=>row.payment_status==='due'?row.balance_due:row.payment_status==='refund'?row.refund_owed:row.payment_status==='paid'?row.net_allocated??row.chargeable:row.chargeable;
 const amountLabel=(row:Row)=>invoiceCopy[row.payment_status==='refund'?'refund':row.payment_status==='due'?'due':row.payment_status==='empty'?'noCharge':'paid'][locale];
 const selectedRow=data?.items.find(row=>row.group_ref===selected);
 return <section className="rst-invoices"><div className="rst-invoice-toolbar"><p>{invoiceCopy.scope[locale]}</p><div aria-label={invoiceCopy.currency[locale]}>{(['CDF','USD'] as const).map(c=><button type="button" key={c} aria-pressed={currency===c} onClick={()=>{setCurrency(c);setBefore('');}}>{c}</button>)}</div></div>
 <form onSubmit={e=>{e.preventDefault();const value=search.trim();if(/^RSG_[A-Za-z0-9_-]+$/.test(value)){open(value);return;}setFilter('all');setQuery(value);setBefore('');}}><label><span className="sr-only">{t('search')}</span><input placeholder={t('search')} type="search" maxLength={64} value={search} onChange={e=>setSearch(e.target.value)}/></label><button aria-label={t('search')}>{t('search')}</button></form>
 <nav aria-label={t('invoices')}>{(['due','paid','refund','all'] as const).map(value=><button key={value} aria-pressed={filter===value} onClick={()=>{setFilter(value);setBefore('');}}>{t(value==='due'?'unpaid':value)}</button>)}</nav>
 {error?<p role="alert">{t('error')} <button onClick={()=>setReload(n=>n+1)}>{t('retry')}</button></p>:loading?<p role="status">{t('loading')}</p>:<><div className="rst-invoice-list">{data?.items.map(row=><button className="rst-invoice-row" key={row.group_ref} onClick={()=>open(row.group_ref)} aria-label={`${t('details')} · ${title(row)}`}><span><strong>{title(row)}</strong><small>{new Date(row.orders?.length===1?row.orders[0].submitted_at:row.created_at).toLocaleString(locale==='ln'?'fr':locale,{timeZone:row.orders?.length===1?row.orders[0].order_timezone??zone??undefined:zone??undefined})}</small></span><span className="rst-invoice-amount"><small>{amountLabel(row)}</small><strong>{formatCompactMoney(amount(row),locale)} {currency}</strong></span><span className="rst-invoice-status">{row.payment_status==='due'&&Number(row.net_allocated)>0?t('partial'):t(row.payment_status==='empty'?'emptyState':row.payment_status==='due'?'unpaid':row.payment_status)}</span></button>)}</div>{data?.items.length===0&&!data.next_before&&<p>{t('empty')}</p>}{data?.next_before&&<button onClick={()=>setBefore(data.next_before!)}>{t('more')}</button>}{before&&<button onClick={()=>setBefore('')}>{t('back')}</button>}</>}
 <RestaurantPosDialog open={!!selected} title={selectedRow?title(selectedRow):t('details')} close={t('back')} busy={paymentBusy} onClose={()=>void close()}><div className="rst-invoice-dialog">{selected&&<><details className="rst-invoice-reference"><summary>{invoiceCopy.reference[locale]}</summary><p>{selected} <button type="button" aria-label={t('copy')} onClick={()=>void navigator.clipboard.writeText(selected).then(()=>setCopyMessage(t('copied'))).catch(()=>setCopyMessage(t('copyFailed')))}>{({en:'Copy',fr:'Copier',ln:'Kopia',sw:'Nakili'}[locale])}</button></p>{copyMessage&&<p role="status">{copyMessage}</p>}{selectedRow?.orders?.map(order=><p key={order.order_ref}>{restaurantOrderLabel(order,locale)} · {new Date(order.submitted_at).toLocaleString(locale==='ln'?'fr':locale,{timeZone:order.order_timezone??zone??undefined})}<small> · {order.order_ref}</small></p>)}</details><RestaurantMoney key={selected} path={path} binding={binding} locale={locale} groupRef={selected} onBusyChange={paymentState} onChanged={changed} recoveryOnly invoiceView/></>}</div></RestaurantPosDialog></section>;
}
