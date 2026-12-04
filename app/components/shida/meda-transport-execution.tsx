'use client';

import {useRef,useState,type FormEvent} from 'react';
import {medaExecutionCopy} from '../../lib/meda-execution-copy';
import {type MedaLocale} from '../../lib/meda-copy';
import {medaParticipationCopy} from '../../lib/meda-participation-copy';
import {MedaPhoto,MedaReport,type MedaCall,type MedaEnquiry} from './meda-participation';
import {NegotiationFacts} from './meda-transport-proposal';

const milestones=['agreement_confirmed','confirm_handover','confirm_custody','depart','declare_delivery','confirm_receipt'] as const;
const actionLabels=['confirm_handover','confirm_custody','report_mismatch','depart','declare_delivery','confirm_receipt','request_cancellation','confirm_cancellation','dispute_cancellation','report_safety'] as const;

export function MedaTransportExecution({locale,conversation,call,binding}:{locale:MedaLocale;conversation:MedaEnquiry;call:MedaCall;binding:string}){
 const a=conversation.agreement,transaction=conversation.transaction,t=medaExecutionCopy[locale];
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[ack,setAck]=useState(false),[inspection,setInspection]=useState(false),[accommodation,setAccommodation]=useState(false);
 const [receiptBy,setReceiptBy]=useState<'self'|'designated_recipient'>('self');
 const [evidence,setEvidence]=useState<string[]>([]),[uploading,setUploading]=useState(false);
 const pending=useRef<{signature:string;key:string}|null>(null);
 if(a?.protocol!==2&&conversation.proposal?.protocol!==2&&!transaction)return null;
 async function submit(action:string,extra:Record<string,unknown>={}){
  if(busy)return;
  const command={action,revision:conversation.revision,version:transaction?.agreement_version??a?.version??0,...extra};
  const signature=JSON.stringify(command);
  if(pending.current?.signature!==signature)pending.current={signature,key:crypto.randomUUID()};
  setBusy(true);setError('');
  try{
   await call(`enquiries/${conversation.reference}/${transaction?'transaction':'agreement'}/`,{
    ...command,...(!transaction?{protocol:2}:{}),operation_key:pending.current.key,
   });
   pending.current=null;setAck(false);setInspection(false);setAccommodation(false);setEvidence([]);
  }catch(cause){
   setError(cause instanceof Error&&cause.message==='meda_stale'?t.stale:t.failed);
  }finally{setBusy(false)}
 }
 function amend(event:FormEvent<HTMLFormElement>){
  event.preventDefault();const data=new FormData(event.currentTarget);
  const weight=String(data.get('weight')??'').trim(),packages=String(data.get('packages')??'').trim();
  if(!weight&&!packages)return;
  void submit('propose_amendment',{...(weight?{weight_kg:weight}:{}),...(packages?{packages:Number(packages)}:{})});
 }
 function mismatch(event:FormEvent<HTMLFormElement>){
  event.preventDefault();const data=new FormData(event.currentTarget);
  void submit('report_mismatch',{mismatch_type:data.get('kind'),reason:String(data.get('reason')??'').trim(),...(evidence.length?{evidence_photos:evidence}:{})});
 }
 function reasoned(event:FormEvent<HTMLFormElement>,action:'request_cancellation'|'dispute_cancellation'|'report_safety'){
  event.preventDefault();const reason=String(new FormData(event.currentTarget).get('reason')??'').trim();
  if(reason.length>=3)void submit(action,{reason,...(action==='report_safety'&&evidence.length?{evidence_photos:evidence}:{})});
 }
 function share(event:FormEvent<HTMLFormElement>){
  event.preventDefault();const data=new FormData(event.currentTarget);
  void submit('share_instructions',{instructions:String(data.get('instructions')??'').trim()});
 }
 async function upload(file:File){
  if(uploading||evidence.length>=5||file.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type)){
   setError(t.failed);return;
  }
  setUploading(true);setError('');
  try{
   const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=reject;reader.readAsDataURL(file)});
   const result=await call('photos/',{operation_key:crypto.randomUUID(),mime:file.type,data}) as unknown as {reference?:string};
   if(!result.reference||!/^MPH_[A-Za-z0-9_-]{1,60}$/.test(result.reference))throw Error();
   setEvidence(current=>[...current,result.reference!]);
  }catch{setError(t.failed)}finally{setUploading(false)}
 }
 const agreed=transaction?.snapshot;
 const actions=transaction?.actions??[];
 const status=transaction?.status;
 const statusLabel=status==='reserved'?t.reservedStatus:status==='handover_pending'||status==='handover_confirmed'?t.handover:
  status==='in_transit'?t.transit:status==='delivery_pending'?t.delivery:status==='completed'?t.completed:
  status==='cancelled'?t.cancelled:status==='cancellation_pending'?t.cancellation_pending:status==='discrepancy'?t.discrepancy:t.pending;
 const measured=transaction?.capacity.mode==='measured';
 const capacity=transaction?.capacity;
 const unit=capacity?.unit==='m3'?'m³':'kg';
 const timeline=transaction?.timeline??[];
 const next=actions.find(action=>actionLabels.includes(action as typeof actionLabels[number]));
 const participation=medaParticipationCopy[locale];
 return <section className="meda-execution" aria-label={t.title}>
  <h3>{t.title}</h3>
  {!transaction&&a?.values&&(a.confirmation_available!==false||a.confirmed||a.payment_terms_required)&&<div className="meda-execution-agreement">
   <h4>{t.pending} · {t.version} {a.version}</h4>
   <p>{a.values.objects.contents}</p>
   <p className="meda-warning">{participation.warning}</p>
   {a.payment_terms_required&&<p role="status">{t.paymentTermsRequired}</p>}
   {!a.payment_terms_required&&a.confirmation_available!==false&&!a.acknowledged&&!a.confirmed&&<>
    <label className="meda-choice"><input type="checkbox" checked={ack} onChange={event=>setAck(event.target.checked)}/>{t.ack}</label>
    <button type="button" disabled={!ack||busy} onClick={()=>void submit('acknowledge')}>{t.acknowledge}</button>
   </>}
   {!a.payment_terms_required&&a.confirmation_available!==false&&a.acknowledged&&!a.confirmed&&<>
    {a.accommodation_required&&<label className="meda-choice"><input type="checkbox" checked={accommodation} onChange={event=>setAccommodation(event.target.checked)}/>{t.quoteAccommodation}</label>}
    <button type="button" className="button button-primary" disabled={busy||(a.accommodation_required&&!accommodation)} onClick={()=>void submit('confirm',a.accommodation_required?{accommodation_confirmed:true}:{})}>{t.confirm}</button>
   </>}
   {a.confirmed&&<p role="status">{t.waitingOther}</p>}
  </div>}
  {transaction&&<>
   <p className="meda-execution-status"><strong>{t.status}: {statusLabel}</strong> · {transaction.role==='sender'?t.sender:t.provider}</p>
   {status==='cancellation_pending'&&<div className="meda-warning" role="status"><p><strong>{t.cancellation_pending}.</strong> {t.cancellationHeld}</p>{transaction.cancellation&&<p>{t.cancellationRequestedBy} {transaction.cancellation.requested_by==='sender'?t.sender:t.provider}: {transaction.cancellation.reason}</p>}</div>}
   {transaction.recovery==='support_resolved'&&<p className="meda-warning" role="status">{t.supportResolved} {transaction.custody_outcome?t[transaction.custody_outcome]:null}</p>}
   {transaction.recovery==='support_required'&&<p className="meda-warning" role="status">{t.supportDisposition}</p>}
   {agreed&&<details className="meda-execution-snapshot"><summary>{t.agreement} · {t.version} {agreed.agreement_version}</summary>
    <NegotiationFacts locale={locale} pricing={agreed.pricing} route={agreed.route} values={agreed.values}/>
    {!!agreed.values.objects.photos?.length&&<div className="meda-photos">{agreed.values.objects.photos.map(ref=><MedaPhoto key={ref} reference={ref} binding={binding} locale={locale}/>)}</div>}
   </details>}
   {capacity&&<div className="meda-execution-capacity"><h4>{t.capacity}</h4>{measured?<dl>
    {capacity.originally_offered!=null&&<><dt>{t.offered}</dt><dd>{capacity.originally_offered} {unit}</dd></>}
    {capacity.allocated!=null&&<><dt>{t.allocated}</dt><dd>{capacity.allocated} {unit}</dd></>}
    {capacity.reserved!=null&&<><dt>{t.reserved}</dt><dd>{capacity.reserved} {unit}</dd></>}
    {capacity.remaining!=null&&<><dt>{t.remaining}</dt><dd>{capacity.remaining} {unit}</dd></>}
   </dl>:<p>{t.accommodation}</p>}</div>}
   <div className="meda-execution-timeline"><h4>{t.title}</h4><ol>{timeline.filter(item=>milestones.includes(item.kind as typeof milestones[number])||item.kind==='report_mismatch'||item.kind==='propose_amendment'||item.kind==='confirm_amendment'||item.kind==='cancel').map((item,index)=><li key={`${item.kind}:${item.at}:${index}`}>
    <strong>{item.kind==='agreement_confirmed'?t.agreement:item.kind in t?t[item.kind as keyof typeof t]:t.status}</strong>
    <time dateTime={item.at}>{new Date(item.at).toLocaleString(locale)}</time>
    {item.role&&<span>{item.role==='sender'?t.sender:t.provider}</span>}
    {'reason' in item&&typeof item.reason==='string'&&<p>{item.reason}</p>}
    {item.evidence_photos?.length? <div className="meda-photos">{item.evidence_photos.map(ref=><MedaPhoto key={ref} reference={ref} binding={binding} locale={locale}/>)}</div>:null}
   </li>)}</ol>{!timeline.length&&<p>{t.noTimeline}</p>}</div>
   <p className="meda-hint">{t.noTracking}</p>
   {next&&<p className="meda-execution-next">{t.status}: {next in t?t[next as keyof typeof t]:t.pending}</p>}
   <div className="meda-execution-actions">
    {actions.some(action=>['confirm_custody','report_mismatch','report_safety','declare_delivery','confirm_receipt'].includes(action))&&<div className="meda-execution-evidence">
     <label>{participation.photos}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading||evidence.length>=5} onChange={event=>{const file=event.target.files?.[0];if(file)void upload(file);event.target.value=''}}/></label>
     {!!evidence.length&&<div className="meda-photos">{evidence.map(ref=><div key={ref}><MedaPhoto reference={ref} binding={binding} locale={locale}/><button type="button" onClick={()=>setEvidence(current=>current.filter(value=>value!==ref))}>{participation.remove}</button></div>)}</div>}
    </div>}
    {actions.includes('confirm_handover')&&<button type="button" className="button button-primary" disabled={busy} onClick={()=>void submit('confirm_handover')}>{t.confirm_handover}</button>}
    {actions.includes('confirm_custody')&&<div className="meda-warning"><p>{t.warning}</p><label className="meda-choice"><input type="checkbox" checked={inspection} onChange={event=>setInspection(event.target.checked)}/>{t.inspection}</label><button type="button" className="button button-primary" disabled={!inspection||busy||uploading} onClick={()=>void submit('confirm_custody',{inspection_confirmed:true,...(evidence.length?{evidence_photos:evidence}:{})})}>{t.confirm_custody}</button></div>}
    {actions.includes('depart')&&<button type="button" className="button button-primary" disabled={busy} onClick={()=>void submit('depart')}>{t.depart}</button>}
    {actions.includes('declare_delivery')&&<button type="button" className="button button-primary" disabled={busy||uploading} onClick={()=>void submit('declare_delivery',evidence.length?{evidence_photos:evidence}:{})}>{t.declare_delivery}</button>}
    {actions.includes('confirm_receipt')&&<div><fieldset disabled={busy}><legend>{t.receiptBy}</legend><label><input type="radio" checked={receiptBy==='self'} onChange={()=>setReceiptBy('self')}/>{t.self}</label><label><input type="radio" checked={receiptBy==='designated_recipient'} onChange={()=>setReceiptBy('designated_recipient')}/>{t.designated_recipient}</label></fieldset><button type="button" className="button button-primary" disabled={busy||uploading} onClick={()=>void submit('confirm_receipt',{receipt_by:receiptBy,...(evidence.length?{evidence_photos:evidence}:{})})}>{t.confirm_receipt}</button></div>}
    {actions.includes('request_cancellation')&&<details><summary>{t.request_cancellation}</summary><form onSubmit={event=>reasoned(event,'request_cancellation')}><label>{t.cancellationReason}<textarea required minLength={3} maxLength={1000} name="reason"/></label><p>{t.cancellationHeld}</p><button type="submit" disabled={busy}>{t.request_cancellation}</button></form></details>}
    {actions.includes('confirm_cancellation')&&<button type="button" disabled={busy} onClick={()=>void submit('confirm_cancellation')}>{t.confirm_cancellation}</button>}
    {actions.includes('dispute_cancellation')&&<details><summary>{t.dispute_cancellation}</summary><form onSubmit={event=>reasoned(event,'dispute_cancellation')}><label>{t.cancellationReason}<textarea required minLength={3} maxLength={1000} name="reason"/></label><button type="submit" disabled={busy}>{t.dispute_cancellation}</button></form></details>}
    {actions.includes('report_safety')&&<details><summary>{t.report_safety}</summary><form onSubmit={event=>reasoned(event,'report_safety')}><label>{t.safetyReason}<textarea required minLength={3} maxLength={1000} name="reason"/></label><button type="submit" disabled={busy}>{t.report_safety}</button></form></details>}
    {actions.includes('report_mismatch')&&<details><summary>{t.report_mismatch}</summary><form onSubmit={mismatch}><label>{t.mismatchKind}<select name="kind"><option value="weight_or_quantity">{t.weight_or_quantity}</option><option value="contents_or_safety">{t.contents_or_safety}</option><option value="other">{t.other}</option></select></label><label>{t.mismatch}<textarea required minLength={3} maxLength={1000} name="reason"/></label><button type="submit" disabled={busy||uploading}>{t.report_mismatch}</button></form></details>}
    {actions.includes('propose_amendment')&&<details><summary>{t.amendment}</summary><form onSubmit={amend}><label>{t.weight}<input name="weight" type="number" min="0.001" max="1000000" step="0.001"/></label><label>{t.packages}<input name="packages" type="number" min="1" max="10000" step="1"/></label><button type="submit" disabled={busy}>{t.propose_amendment}</button></form></details>}
    {transaction.amendment?.status==='pending'&&<div className="meda-execution-amendment"><p>{t.amendment} · {t.version} {transaction.amendment.version}</p><p>{Object.entries(transaction.amendment.changes).map(([key,value])=>`${key==='weight_kg'?t.weight:t.packages}: ${value}`).join(' · ')}</p>
     {actions.includes('confirm_amendment')&&<button type="button" disabled={busy} onClick={()=>void submit('confirm_amendment',{amendment_version:transaction.amendment!.version})}>{t.confirm_amendment}</button>}
     {actions.includes('decline_amendment')&&<button type="button" disabled={busy} onClick={()=>void submit('decline_amendment',{amendment_version:transaction.amendment!.version})}>{t.decline_amendment}</button>}
    </div>}
    {actions.includes('share_instructions')&&<details><summary>{t.instructions}</summary><form onSubmit={share}><label>{t.instructions}<textarea required minLength={3} maxLength={1000} name="instructions"/></label><button type="submit" disabled={busy}>{t.share_instructions}</button></form></details>}
    {transaction.instructions&&<div className="meda-private">{Object.entries(transaction.instructions).map(([role,value])=>value&&<p key={role}><strong>{role==='sender'?t.sender:t.provider}:</strong> {value}</p>)}</div>}
   </div>
   <p className="meda-hint">{t.payment}</p>
   <MedaReport locale={locale} reference={transaction.reference} call={call} binding={binding} kind="transaction"/>
  </>}
  {error&&<p role="alert">{error} <button type="button" onClick={()=>void call(`enquiries/${conversation.reference}/`)}>{t.retry}</button></p>}
 </section>;
}
