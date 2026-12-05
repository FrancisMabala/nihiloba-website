'use client';

import {useEffect,useId,useRef,useState} from 'react';
import Image from 'next/image';
import type {MedaLocale} from '../../lib/meda-copy';
import {medaCopy} from '../../lib/meda-copy';
import {medaIntentionCopy} from '../../lib/meda-intention-copy';
import {medaParticipationCopy} from '../../lib/meda-participation-copy';
import {
 containerGoods,containerServices,containerPaymentTimes,deliveryFeeModes,packagingSuppliers,medaContainerCopy,
} from '../../lib/meda-container-copy';
import type {MedaCarton,MedaDetails,MedaListing} from './meda-listing-form';
import {cartonPresets} from '../../lib/meda-publication-options';
import {medaPublicationCopy} from '../../lib/meda-publication-copy';

export type ContainerTerms = {
 dropoff_area?:string;
 pickup_area?:string;
 destination_delivery_area?:string;
 destination_arrangements?:string;
 delivery_fee?:{mode:typeof deliveryFeeModes[number];amount?:string|number|null;currency?:string|null}|null;
 accepted_goods?:Array<typeof containerGoods[number]>;
 other_goods?:string;
 included_services?:Array<typeof containerServices[number]>;
 excluded_services?:Array<typeof containerServices[number]>;
 payment_timing?:typeof containerPaymentTimes[number]|null;
};

const cartonNumbers = ['length_cm','width_cm','height_cm','price','max_weight_kg','packaging_charge'] as const;
const blankCarton:MedaCarton={name:'',length_cm:null,width_cm:null,height_cm:null,price:null,currency:'USD',
 max_weight_kg:null,supplied:false,packaging_supplier:'customer',packaging_charge:null};

export function ContainerCollection({locale,details}:{locale:MedaLocale;details:MedaDetails}){
 const t=medaContainerCopy[locale],c=medaIntentionCopy[locale];
 const [mode,setMode]=useState(['pickup','dropoff','both'].includes(details.collection_mode??'')?details.collection_mode!:'');
 const terms=details.container_terms;
 return <>
  <label>{c.collectionMode}
   <select name="collection_mode" required value={mode} onChange={event=>setMode(event.target.value)}>
    <option value="" disabled>{c.collectionMode}</option>
    {(['pickup','dropoff','both'] as const).map(key=><option key={key} value={key}>{c[key]}</option>)}
   </select>
  </label>
  <label hidden={!['dropoff','both'].includes(mode)}>{t.dropoffArea}
   <input name="container_dropoff" required disabled={!['dropoff','both'].includes(mode)}
    minLength={3} maxLength={150} defaultValue={terms?.dropoff_area??(details.collection_mode!=='pickup'?details.collection_area:'')}/>
  </label>
  <label hidden={!['pickup','both'].includes(mode)}>{t.pickupArea}
   <input name="container_pickup" required disabled={!['pickup','both'].includes(mode)}
    minLength={3} maxLength={150} defaultValue={terms?.pickup_area??(details.collection_mode!=='dropoff'?details.collection_area:'')}/>
  </label>
  <p className="meda-hint">{t.areaPrivacy}</p>
 </>;
}

export function ContainerCartons({locale,cartons,onChange,currencies,legacy=false}:{locale:MedaLocale;cartons:MedaCarton[];onChange:(rows:MedaCarton[])=>void;currencies:string[];legacy?:boolean}){
 const c=medaIntentionCopy[locale],t=medaContainerCopy[locale],g=medaCopy[locale],x=medaParticipationCopy[locale];
 const publication=medaPublicationCopy[locale];
 const dialog=useRef<HTMLDialogElement>(null),returnFocus=useRef<HTMLButtonElement|null>(null);
 const title=useId();
 const [editing,setEditing]=useState<{index:number;row:MedaCarton}|null>(null);
 const isEditing=editing!==null;
 useEffect(()=>{
  const element=dialog.current;
  if(isEditing&&element&&!element.open)element.showModal();
 },[isEditing]);
 const labels=[c.length,c.width,c.height,c.cartonPrice,x.maxWeight,t.packagingCharge];
 const show=(index:number,target:HTMLButtonElement)=>{
  returnFocus.current=target;
  const row=cartons[index];
  setEditing({index,row:row?{...row,packaging_supplier:row.packaging_supplier??(row.supplied?'provider':'customer')}:{...blankCarton}});
 };
 function update(data:Partial<MedaCarton>){
  setEditing(current=>current?{...current,row:{...current.row,...data}}:null);
 }
 function save(){
  if(!editing)return;
  const invalid=Array.from(dialog.current?.querySelectorAll('input,select')??[])
   .find(input=>!(input as HTMLInputElement).checkValidity()) as HTMLInputElement|undefined;
  if(invalid){invalid.reportValidity();return;}
  const {name,packaging_supplier,packaging_charge,...legacyRow}=editing.row;
  const trimmedName=name?.trim();
  if(!legacy&&!trimmedName){
   dialog.current?.querySelector('input')?.focus();
   return;
  }
  const row=legacy?legacyRow:{...legacyRow,name:trimmedName,packaging_supplier,packaging_charge};
  onChange(editing.index===cartons.length?[...cartons,row]:cartons.map((value,index)=>index===editing.index?row:value));
  dialog.current?.close();
 }
 const editingRow=editing?.row??blankCarton;
 const presetIndex=(preset:typeof cartonPresets[number])=>cartons.findIndex(row=>
  Number(row.length_cm)===preset.length_cm&&Number(row.width_cm)===preset.width_cm&&Number(row.height_cm)===preset.height_cm);
 const presetCurrency=cartonPresets.map(preset=>cartons[presetIndex(preset)]?.currency).find(Boolean)??'USD';
 return <fieldset className="meda-container-section meda-cartons meda-form-wide">
  <legend>{legacy?c.cartons:publication.cartonFormats}</legend>
  {!legacy&&<>
   <p className="meda-hint">{publication.cartonHelp} {publication.presetNotice}</p>
   <label className="meda-preset-currency">{g.currency}<select value={presetCurrency} onChange={event=>{
    const currency=event.currentTarget.value;
    onChange(cartons.map(row=>cartonPresets.some(preset=>Number(row.length_cm)===preset.length_cm&&Number(row.width_cm)===preset.width_cm&&Number(row.height_cm)===preset.height_cm)?{...row,currency}:row));
   }}>{currencies.map(currency=><option key={currency}>{currency}</option>)}</select></label>
   <div className="meda-illustrated-grid meda-carton-presets">{cartonPresets.map(preset=>{
    const index=presetIndex(preset),selected=index!==-1;
    return <div key={preset.key} className="meda-illustrated-choice" data-selected={selected}>
     <button type="button" className="meda-illustrated-select" aria-pressed={selected} onClick={()=>{
      if(selected)onChange(cartons.filter((_,position)=>position!==index));
      else onChange([...cartons,{...blankCarton,name:publication[preset.key],length_cm:preset.length_cm,width_cm:preset.width_cm,height_cm:preset.height_cm,currency:presetCurrency}]);
     }}>
      <span className="meda-choice-indicator" aria-hidden="true">{selected?'✓':''}</span>
      <Image src={preset.image} alt="" width={200} height={160}/>
      <strong>{publication[preset.key]}</strong>
      <small>{preset.length_cm} × {preset.width_cm} × {preset.height_cm} cm</small>
     </button>
     {selected&&<><label>{c.cartonPrice} ({presetCurrency})<input type="number" min="0.01" max="1000000000" step="0.01" required value={cartons[index].price??''} onChange={event=>onChange(cartons.map((row,position)=>position===index?{...row,price:event.currentTarget.value||null}:row))}/></label>
      <button type="button" className="meda-preset-edit" onClick={event=>show(index,event.currentTarget)}>{t.editCarton}</button></>}
    </div>;
   })}</div>
  </>}
  {cartons.map((row,index)=>!legacy&&cartonPresets.some(preset=>Number(row.length_cm)===preset.length_cm&&Number(row.width_cm)===preset.width_cm&&Number(row.height_cm)===preset.height_cm)?null:<article className="meda-container-carton-card" key={index}>
   <div><strong>{row.name||`${c.carton} ${index+1}`}</strong>
    <p>{row.length_cm} × {row.width_cm} × {row.height_cm} cm{row.max_weight_kg!=null&&` · ≤ ${row.max_weight_kg} kg`}</p>
    <small>{t[row.packaging_supplier??(row.supplied?'provider':'customer')]}</small>
   </div>
   <div><strong>{row.price} {row.currency}</strong><p>{c.cartonPrice}</p>
    {row.packaging_charge!=null&&<small>{t.packagingCharge} · {row.packaging_charge} {row.currency}</small>}
   </div>
   <div className="meda-container-card-actions">
    <button type="button" onClick={event=>show(index,event.currentTarget)}>{t.editCarton}</button>
    <button type="button" onClick={()=>onChange(cartons.filter((_,position)=>position!==index))}>{x.remove}</button>
   </div>
  </article>)}
  <button type="button" disabled={cartons.length>=20} onClick={event=>show(cartons.length,event.currentTarget)}>{c.addCarton}</button>
  <dialog ref={dialog} className="meda-container-dialog" aria-labelledby={title}
   onClose={()=>{setEditing(null);returnFocus.current?.focus();}}
   onKeyDown={event=>{if(event.key==='Enter'&&event.target instanceof HTMLInputElement){event.preventDefault();save();}}}>
   <h3 id={title}>{editing?.index===cartons.length?c.addCarton:t.editCarton}</h3>
   <fieldset disabled={!editing}>
    {!legacy&&<label className="meda-form-wide">{t.cartonName}<input required maxLength={80}
     value={editingRow.name??''} onChange={event=>update({name:event.target.value})}/></label>}
    {cartonNumbers.map((key,index)=>{
     if(key==='packaging_charge'&&(legacy||editingRow.packaging_supplier==='customer'))return null;
     const step=key==='max_weight_kg'?0.001:0.01;
     const min=legacy&&key==='price'?0:step;
     return <label key={key}>{labels[index]}<input type="number" required={index<4} min={min} step={step}
      max={index<3?10000:key==='max_weight_kg'?1000000:1000000000} value={editingRow[key]??''}
      onChange={event=>update({[key]:event.target.value||null})}/></label>;
    })}
    <label>{g.currency}<select value={editingRow.currency??'USD'} required onChange={event=>update({currency:event.target.value})}>
     {currencies.map(key=><option key={key}>{key}</option>)}
    </select></label>
    {legacy?<label className="meda-choice"><input type="checkbox" checked={editingRow.supplied}
     onChange={event=>update({supplied:event.target.checked})}/>{c.supplied}</label>:<label className="meda-container-supplier">{t.packagingSupplier}<select value={editingRow.packaging_supplier??'customer'} onChange={event=>{
     const supplier=event.target.value as MedaCarton['packaging_supplier'];
     update({packaging_supplier:supplier,supplied:supplier!=='customer',...(supplier==='customer'?{packaging_charge:null}:{})});
    }}>{packagingSuppliers.map(key=><option key={key} value={key}>{t[key]}</option>)}</select></label>}
   </fieldset>
   <div className="meda-container-card-actions">
    <button type="button" onClick={()=>dialog.current?.close()}>{g.cancel}</button>
    <button type="button" className="button button-primary" onClick={save}>{t.saveCarton}</button>
   </div>
  </dialog>
 </fieldset>;
}

export function ContainerTermsFacts({locale,details,owner=false,deliveryRoute}:{locale:MedaLocale;details:MedaDetails;owner?:boolean;deliveryRoute?:MedaListing['delivery_route']}){
 const t=medaContainerCopy[locale],c=medaIntentionCopy[locale],x=medaParticipationCopy[locale];
 const {container_terms:terms,cartons,bulky}=details;
 const fee=terms?.delivery_fee;
 return <>
  {owner&&terms?.dropoff_area&&<><dt>{t.dropoffArea}</dt><dd>{terms.dropoff_area}</dd></>}
  {owner&&terms?.pickup_area&&<><dt>{t.pickupArea}</dt><dd>{terms.pickup_area}</dd></>}
  {cartons?.map((row,index)=><div key={index} className="meda-fact-group">
   <dt>{row.name||`${c.carton} ${index+1}`}</dt>
   <dd>{row.length_cm} × {row.width_cm} × {row.height_cm} cm<br/>
    <strong>{row.price} {row.currency} / {x.package}</strong><br/>
    {row.packaging_supplier?t[row.packaging_supplier]:row.supplied?c.supplied:c.customerCarton}
    {row.max_weight_kg&&` · ${x.maxWeight}: ${row.max_weight_kg} kg`}
    {row.packaging_charge!=null&&<><br/>{t.packagingCharge} · {row.packaging_charge} {row.currency}</>}
   </dd>
  </div>)}
  {bulky&&<><dt>{c.bulky}</dt><dd>{bulky.basis==='quote'?c.quote:`${bulky.price} ${bulky.currency} / ${c[bulky.basis]}`}</dd></>}
  {details.destination_mode&&<><dt>{medaPublicationCopy[locale].containerDestination}</dt><dd>{medaPublicationCopy[locale][details.destination_mode==='collection'?'pickup':details.destination_mode as 'delivery'|'both'|'agree']}</dd></>}
  {owner&&terms?.destination_delivery_area&&<><dt>{t.deliveryArea}</dt><dd>{terms.destination_delivery_area}</dd></>}
  {owner&&terms?.destination_arrangements&&<><dt>{t.arrangements}</dt><dd>{terms.destination_arrangements}</dd></>}
  {!owner&&deliveryRoute&&<>
   <dt>{t.deliveryRoute}</dt>
   <dd>{[deliveryRoute.city,deliveryRoute.country].filter(Boolean).join(', ')} · {t.deliveryToAgree}</dd>
  </>}
  {owner&&!fee&&details.destination_charges&&<><dt>{c.destinationCharges}</dt><dd>{details.destination_charges}</dd></>}
  {fee&&<><dt>{t.deliveryFee}</dt><dd>{t[fee.mode]}{fee.mode==='extra'&&` · ${fee.amount!=null?`${fee.amount} ${fee.currency}`:c.quote}`}</dd></>}
  {terms?.accepted_goods?.length?<><dt>{c.accepted}</dt><dd>{terms.accepted_goods.map(key=>key==='other'&&terms.other_goods?`${t[key]}: ${terms.other_goods}`:t[key]).join(' · ')}</dd></>:null}
  {terms?.included_services?.length?<><dt>{c.included}</dt><dd>{terms.included_services.map(key=>t[key]).join(' · ')}</dd></>:null}
  {terms?.excluded_services?.length?<><dt>{c.excluded}</dt><dd>{terms.excluded_services.map(key=>t[key]).join(' · ')}</dd></>:null}
  {terms?.payment_timing&&<><dt>{c.timing}</dt><dd>{t[`pay_${terms.payment_timing}`]}</dd></>}
 </>;
}

export function ContainerConditions({locale,details,currencies}:{locale:MedaLocale;details:MedaDetails;currencies:string[]}){
 const t=medaContainerCopy[locale],c=medaIntentionCopy[locale],g=medaCopy[locale],terms=details.container_terms;
 const publication=medaPublicationCopy[locale];
 const [destination,setDestination]=useState(['collection','delivery','both','agree'].includes(details.destination_mode??'')?details.destination_mode!:'');
 const [otherGoods,setOtherGoods]=useState(terms?.accepted_goods?.includes('other')??false);
 const [fee,setFee]=useState(terms?.delivery_fee?.mode??'');
 const [amount,setAmount]=useState(String(terms?.delivery_fee?.amount??''));
 const [timing,setTiming]=useState(terms?.payment_timing??'');
 const [services,setServices]=useState({included:terms?.included_services??[],excluded:terms?.excluded_services??[]});
 const delivery=destination==='delivery'||destination==='both';
 return <>
  <fieldset className="meda-container-section meda-choice-group">
   <legend>{c.accepted}</legend>
   {containerGoods.map(key=><label key={key} className="meda-choice"><input type="checkbox" name="container_goods"
    value={key} defaultChecked={terms?.accepted_goods?.includes(key)} onChange={key==='other'?event=>setOtherGoods(event.target.checked):undefined}/>{t[key]}</label>)}
   {otherGoods&&<label className="meda-form-wide">{publication.goodsOther}<input name="container_other_goods" required maxLength={120} defaultValue={terms?.other_goods??''}/></label>}
  </fieldset>
  <label>{publication.containerDestination}<select required name="destination_mode" value={destination} onChange={e=>setDestination(e.target.value)}>
   <option value="" disabled>{publication.containerDestination}</option>
   {(['collection','delivery','both','agree'] as const).map(key=><option key={key} value={key}>{publication[key==='collection'?'pickup':key]}</option>)}
  </select></label>
  <label hidden={!delivery}>{t.deliveryArea}<input name="container_delivery_area" required disabled={!delivery} minLength={3} maxLength={150}
   defaultValue={terms?.destination_delivery_area}/></label>
  <label>{t.arrangements}<input name="container_arrangements" maxLength={300} defaultValue={terms?.destination_arrangements}/></label>
  <label hidden={!delivery}>{t.deliveryFee}<select name="container_fee" required disabled={!delivery} value={fee} onChange={e=>setFee(e.target.value as typeof fee)}>
   <option value="" disabled>{t.deliveryFee}</option>
   {deliveryFeeModes.map(key=><option key={key} value={key}>{t[key]}</option>)}
  </select></label>
  <label hidden={!delivery||fee!=='extra'}>{t.feeAmount}<input type="number" name="container_fee_amount"
   disabled={!delivery||fee!=='extra'} min=".01" max="1000000000" step=".01" value={amount} onChange={e=>setAmount(e.target.value)}/>
   <small>{t.quoteFee}</small></label>
  <label hidden={!delivery||fee!=='extra'||!amount}>{g.currency}<select name="container_fee_currency" disabled={!delivery||fee!=='extra'||!amount}
   defaultValue={terms?.delivery_fee?.currency??'USD'}>{currencies.map(key=><option key={key}>{key}</option>)}</select></label>
  <p className="meda-hint">{t.areaPrivacy}</p>
  <label>{c.timing}<select name="container_timing" required value={timing} onChange={e=>setTiming(e.target.value as typeof timing)}>
   <option value="" disabled>{c.timing}</option>
   {containerPaymentTimes.map(key=><option key={key} value={key}>{t[`pay_${key}`]}</option>)}
  </select></label>
  {timing==='deposit_balance'&&<p className="meda-hint">{t.deposit}</p>}
  <details className="meda-form-wide meda-container-section">
   <summary>{publication.services}</summary>
   <div className="meda-fee-rows">{containerServices.map(key=>{
    const state=services.included.includes(key)?'included':services.excluded.includes(key)?'excluded':'';
    return <label key={key}>{t[key]}<select value={state} onChange={event=>{
     const value=event.currentTarget.value;
     setServices(current=>({included:current.included.filter(item=>item!==key).concat(value==='included'?[key]:[]),
      excluded:current.excluded.filter(item=>item!==key).concat(value==='excluded'?[key]:[])}));
    }}><option value="">{publication.unspecified}</option><option value="included">{publication.included}</option><option value="excluded">{publication.excluded}</option></select>
    {state&&<input type="hidden" name={`container_${state}`} value={key}/>}</label>;
   })}</div>
   <p className="meda-hint">{t.customs}</p>
  </details>
 </>;
}
