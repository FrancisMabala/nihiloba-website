import {formatOfferSelection as format, type OfferFormat} from './text-format-v1';
export type {OfferFormat};
// Website history has always persisted asterisk emphasis.
export function formatOfferSelection(value:string,start:number,end:number,style:OfferFormat,placeholder:string) {
  return format(value,start,end,style,placeholder,'*');
}
