import type {MedaListing} from '../components/shida/meda-listing-form';
const valueFields=['title','side','category','origin_country','origin_city','destination_country','destination_city','departure_at','deadline_at','capacity','unit','description','price','currency','price_basis','details','carrier_message','sender_message'] as const;
function canonical(value:unknown):string{
 if(Array.isArray(value))return `[${value.map(canonical).join(',')}]`;
 if(value!==null&&typeof value==='object')return `{${Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([key,item])=>`${JSON.stringify(key)}:${canonical(item)}`).join(',')}}`;
 return JSON.stringify(value)??'undefined';
}
function sameValues(saved:MedaListing,current:MedaListing){return valueFields.every(field=>canonical(saved[field])===canonical(current[field]));}
function possibleCollectionCutoff(saved:MedaListing,current:MedaListing){
 if(saved.side!=='offer'||saved.category!=='container'||!saved.details?.collection_to||!current.deadline_at||!current.departure_at)return false;
 const cutoff=Date.parse(current.deadline_at),departure=Date.parse(current.departure_at);
 const earlier=saved.deadline_at===null||cutoff<Date.parse(saved.deadline_at);
 return earlier&&cutoff<=departure&&sameValues({...saved,deadline_at:current.deadline_at},current);
}
/** Memory belongs to one identity-keyed workspace; no private draft browser storage. */
export class MedaPublication {
 private saved:{row:MedaListing;values:string}|null=null;
 reset(){this.saved=null;}
 async save(call:(path:string,body?:object)=>Promise<MedaListing>,initial:MedaListing|null,values:object,operation:string,publish:boolean,onDraft:(row:MedaListing)=>void,declaration?:{accepted:true;version:1;category:MedaListing['category']}){
  const signature=JSON.stringify(values),prior=this.saved,existing=prior?.row??initial;
  const row=prior?.values===signature?prior.row:await call(existing?`listings/${existing.reference}/`:'listings/',existing?{action:'save',revision:existing.revision,values,...(existing.status==='published'&&declaration?{declaration}:{})}:{operation_key:operation,values});
  this.saved={row,values:signature};onDraft(row);
  let result=row;
  if(publish&&(row.status==='draft'||row.status==='paused')){
   const action=row.status==='paused'?'resume':'publish';
   const path=`listings/${row.reference}/`;
   const command={action,revision:row.revision,...(declaration?{declaration}:{})};
   try{result=await call(path,command);}
   catch(error){
    const status=error&&typeof error==='object'&&'status' in error?error.status:null;
    if(status===401||status===403||status===404||status===422||status===429)throw error;
    // A response can be lost after commit. Re-read the exact owner-only resource;
    // neither a different revision nor modified terms prove this publication.
    const current=await call(path);
    if(current.reference!==row.reference||typeof row.revision!=='number')throw Error('meda_stale');
    const unchanged=sameValues(row,current);
    if(current.status==='published'&&current.revision===row.revision+1){
     if(unchanged)result=current;
     else if(possibleCollectionCutoff(row,current)){
      // The server alone can confirm the saved transition and its source revision.
      const replay=await call(path,command);
      if(replay.reference!==current.reference||replay.status!==current.status
       ||replay.revision!==current.revision||!sameValues(current,replay))throw Error('meda_stale');
      result=replay;
     }else throw Error('meda_stale');
    }else if(unchanged&&current.status===row.status&&current.revision===row.revision)throw error;
    else throw Error('meda_stale');
   }
  }
  this.saved=null;return result;
 }
}
