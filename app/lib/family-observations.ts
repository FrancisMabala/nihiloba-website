import {record} from "./children-access";
import {date,text} from "./family-lessons";

const areas=["learning","language","participation","independence"] as const;
export function publishedObservations(value:unknown){
  if(!record(value)||Object.keys(value).length!==1||!Array.isArray(value.observations)||
     value.observations.length>400)throw Error();
  const observations=value.observations.map((entry:unknown)=>{
    if(!record(entry)||Object.keys(entry).length!==3||!date(entry.observed)||
      !text(entry.summary,400)||entry.summary.includes("\n"))throw Error();
    const area=areas.find(a=>a===entry.area);
    if(!area)throw Error();
    return {area,observed:entry.observed,summary:entry.summary};
  });
  return {observations};
}
