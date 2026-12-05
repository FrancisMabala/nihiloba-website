// The seller gateway admits only this protected location shape. Private street
// and map coordinates must never pass through the general public/profile DTO.
const textLimits={city:200,commune:200,quartier:200,public_address:2000,landmark:2000,private_avenue:2000,private_number:100} as const;
const keys=['country_code',...Object.keys(textLimits),'address_visibility','private_latitude','private_longitude'] as const;
function object(value:unknown):value is Record<string,unknown>{return !!value&&typeof value==='object'&&!Array.isArray(value);}
function point(value:unknown,limit:number){return value===null||typeof value==='number'&&Number.isFinite(value)&&Math.abs(value)<=limit;}

export function validLocationBody(value:unknown):boolean{
 if(!object(value)||Object.keys(value).sort().join(',')!=='expected_updated_at,fields'||typeof value.expected_updated_at!=='string'||!value.expected_updated_at||value.expected_updated_at.length>64||!object(value.fields))return false;
 const fields=value.fields,changed=Object.keys(fields);
 if(!changed.some(key=>key!=='confirm_location')||changed.some(key=>![...keys,'confirm_location'].includes(key)))return false;
 if('confirm_location' in fields&&fields.confirm_location!==true)return false;
 if('country_code' in fields&&fields.country_code!=='CD')return false;
 if('city' in fields&&(typeof fields.city!=='string'||!fields.city.trim()||fields.city.length>200))return false;
 if('address_visibility' in fields&&fields.address_visibility!=='broad'&&fields.address_visibility!=='public')return false;
 for(const [key,limit] of Object.entries(textLimits))if(key in fields&&key!=='city'&&fields[key]!==null&&(typeof fields[key]!=='string'||(fields[key] as string).length>limit))return false;
 if('private_latitude' in fields||'private_longitude' in fields){
  if(!('private_latitude' in fields&&'private_longitude' in fields)||!point(fields.private_latitude,90)||!point(fields.private_longitude,180)||(fields.private_latitude===null)!==(fields.private_longitude===null))return false;
 }
 return true;
}

export function projectLocation(value:unknown):Record<string,unknown>|null{
 if(!object(value)||typeof value.revision!=='string'||!value.revision||value.revision.length>64||typeof value.location_confirmed!=='boolean'||value.address_visibility!=='broad'&&value.address_visibility!=='public'||!point(value.private_latitude,90)||!point(value.private_longitude,180))return null;
 if(value.country_code!==null&&(typeof value.country_code!=='string'||!/^[A-Z]{2}$/.test(value.country_code)))return null;
 for(const [key,limit] of Object.entries(textLimits))if(value[key]!==null&&(typeof value[key]!=='string'||(value[key] as string).length>limit))return null;
 if(value.timezone_name!==null&&(typeof value.timezone_name!=='string'||value.timezone_name.length>100))return null;
 if((value.private_latitude===null)!==(value.private_longitude===null))return null;
 return Object.fromEntries([...keys,'timezone_name','revision','location_confirmed'].map(key=>[key,value[key]]));
}
