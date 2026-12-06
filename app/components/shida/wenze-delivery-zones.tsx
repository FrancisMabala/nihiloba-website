import {CommuneMultiSelect,selectedCommunes} from './commune-multi-select';
import {shopText} from '../../lib/wenze-shop-copy';
import type {WenzeLocale} from '../../lib/wenze-copy';
import './wenze-address-selector.css';

export const deliveryZones=selectedCommunes;
export function DeliveryZones({value,options,locale,remove,change}:{value:string;options:string[];locale:WenzeLocale;remove:string;change:(v:string)=>void}){
 const t=(key:string)=>shopText(locale,key);
 return <CommuneMultiSelect value={value} options={options} onChange={change} label={t('zones')} searchLabel={t('searchZones')} summary={count=>count?t(count===1?'oneZone':'selectedZones').replace('{n}',String(count)):t('chooseZones')} selectAllLabel={{fr:'Tout sélectionner',en:'Select all',ln:'Pona nyonso',sw:'Chagua zote'}[locale]} clearLabel={{fr:'Tout désélectionner',en:'Deselect all',ln:'Longola nyonso',sw:'Ondoa zote'}[locale]} removeLabel={remove}/>;
}
