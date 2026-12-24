import {cache} from "react";
import {genuine} from "../../lib/public-discovery";
import {request} from "./public-client";

const referencePattern=/^MED_[A-Za-z0-9_-]{1,60}$/;
function place(value:unknown){
  return typeof value==="string" && /^[\p{L}\p{M} .’'()-]{1,100}$/u.test(value) ? value.trim() : "";
}
function route(value:unknown){
  if(!value||typeof value!=="object"||!genuine(value))return null;
  const row=value as Record<string,unknown>;
  const reference=row.reference;
  const from=place(row.origin_city)||place(row.origin_country);
  const to=place(row.destination_city)||place(row.destination_country);
  if(typeof reference!=="string"||!referencePattern.test(reference)||!from||!to)return null;
  const date=row.departure_at??row.desired_date;
  if(date!=null && (typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!(Date.parse(date+"T23:59:59Z")>Date.now())))return null;
  const {category,side}=row;
  if(category!=="luggage"&&category!=="container"&&category!=="airport")return null;
  if(side!=="request"&&side!=="offer")return null;
  return {reference,from,to,date:date??null,category,side} as const;
}
export async function medaPreviews(page:number,reference?:string){
  const query=new URLSearchParams({page:String(page)});
  if(reference)query.set("reference",reference);
  const data=await request("/api/meda/listings?"+query,false,undefined,"public") as Record<string,unknown>;
  if(!Array.isArray(data.items)||data.page!==page||typeof data.has_more!=="boolean")throw Error("Invalid preview response");
  return {items:data.items.map(route).filter(item=>item!==null),has_more:data.has_more};
}
export const medaPreview=cache(async(reference:string)=>{
  if(!referencePattern.test(reference))return null;
  return (await medaPreviews(1,reference)).items.find(item=>item.reference===reference)??null;
});
