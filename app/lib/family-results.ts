import {record} from "./children-access";

const skills=["acquired","in_progress","needs_support","not_observed"] as const;
const exact=(v:unknown,n:number):v is Record<string,unknown>=>record(v)&&Object.keys(v).length===n;
const units=(v:unknown,min=1):v is number=>typeof v==="number"&&Number.isInteger(v)&&v>=min&&v<=1000000;
function label(v:unknown){
  if(typeof v!=="string"||!v.trim()||v.length>160||/[\p{Cc}\p{Cf}]/u.test(v))throw Error();
  return v;
}

export function heading(v:unknown){
  if(typeof v!=="string"||!v.length||v.length>160)throw Error();
  // School labels may have been pasted from a formatted document.
  return v.replace(/[\p{Cc}\p{Cf}]/gu,"").trim()||"—";
}

// Revalidate on both sides of the gateway. Keep the published ratio exact.
export function publishedResults(data:unknown){
  if(!exact(data,1)||!Array.isArray(data.results)||data.results.length>500)throw Error();
  return {results:data.results.map((entry:unknown)=>{
    if(!exact(entry,6))throw Error();
    const {policy,items,values,preview}=entry;
    const period=heading(entry.period),subject=heading(entry.subject);
    if(!Array.isArray(items)||!items.length||items.length>100||!Array.isArray(values)||values.length!==items.length||
      !record(preview)||preview.complete!==true)throw Error();
    const names=items.map((v:unknown)=>{if(!record(v))throw Error();return label(v.name);});
    if(new Set(names).size!==names.length)throw Error();
    const ordered=values.slice().sort((a,b)=>a.index-b.index);
    if(policy==="qualitative"){
      const observed=preview.skills;
      if(!exact(preview,2)||!Array.isArray(observed)||observed.length!==items.length)throw Error();
      const ratings=ordered.map((value:unknown,index)=>{
        const skill=observed[index];
        if(!exact(items[index],1)||!exact(value,2)||value.index!==index||!exact(skill,2)||
          skill.name!==names[index]||skill.status!==value.status)throw Error();
        const status=skills.find(key=>key===value.status);
        if(!status)throw Error();
        return {index,status};
      });
      return {period,subject,policy:"qualitative" as const,items:names.map(name=>({name})),values:ratings,
        preview:{complete:true,skills:ratings.map(({index,status})=>({name:names[index],status}))}};
    }
    if(policy!=="weighted_normalized"||!exact(preview,5)||!units(preview.scale)||
      !Array.isArray(preview.incomplete)||preview.incomplete.length||!Array.isArray(preview.exempt))throw Error();
    const components=items.map((v:unknown,index)=>{
      if(!exact(v,3)||!units(v.maximum)||!units(v.weight))throw Error();
      return {name:names[index],maximum:v.maximum,weight:v.weight};
    });
    const exempt:string[]=[];
    const marks=ordered.map((v:unknown,index)=>{
      if(!exact(v,3)||v.index!==index)throw Error();
      if(v.status==="exempt"&&v.points===null){
        exempt.push(names[index]);
        return {index,status:"exempt" as const,points:null};
      }
      if(v.status!=="graded"||!units(v.points,0)||v.points>components[index].maximum)throw Error();
      return {index,status:"graded" as const,points:v.points};
    });
    if(JSON.stringify(exempt)!==JSON.stringify(preview.exempt))throw Error();
    const ratio=preview.total;
    let total=null;
    if(exempt.length===items.length){
      if(ratio!==null)throw Error();
    }else{
      if(!exact(ratio,2)||typeof ratio.numerator!=="string"||typeof ratio.denominator!=="string"||
        !/^(?:0|[1-9]\d{0,639})$/.test(ratio.numerator)||!/^[1-9]\d{0,639}$/.test(ratio.denominator)||
        BigInt(ratio.numerator)>BigInt(preview.scale)*BigInt(ratio.denominator))throw Error();
      // Check the configured weighted policy exactly, without rounding or
      // turning an exemption into a zero. The server owns the published mark.
      let sum=BigInt(0),common=BigInt(1),weights=BigInt(0);
      for(const {index,points} of marks){
        if(points===null)continue;
        const maximum=BigInt(components[index].maximum),weight=BigInt(components[index].weight);
        sum=sum*maximum+BigInt(points)*weight*common;
        common*=maximum;
        weights+=weight;
      }
      if(sum*BigInt(preview.scale)*BigInt(ratio.denominator)!==
        BigInt(ratio.numerator)*common*weights)throw Error();
      total={numerator:ratio.numerator,denominator:ratio.denominator};
    }
    return {period,subject,policy:"weighted_normalized" as const,items:components,values:marks,
      preview:{complete:true,exempt,incomplete:[],scale:preview.scale,total}};
  })};
}

export function showMark(ratio:{numerator:string;denominator:string},locale:string){
  const n=BigInt(ratio.numerator),d=BigInt(ratio.denominator);
  let remainder=n%d,decimal="";
  while(remainder&&decimal.length<6){
    remainder*=BigInt(10);
    decimal+=String(remainder/d);
    remainder%=d;
  }
  if(remainder)return "("+ratio.numerator+" / "+ratio.denominator+")";
  const separator=new Intl.NumberFormat(locale).formatToParts(1.1).find(p=>p.type==="decimal")?.value??".";
  return String(n/d)+(decimal?separator+decimal:"");
}
