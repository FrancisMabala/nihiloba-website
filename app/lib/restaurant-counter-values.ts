export type CounterOption={key:string;label:string;amount:string};
export type CounterOptions={portions:CounterOption[];extras:CounterOption[]};
// Decimal money never passes through floating point, including estimates/change.
export function cents(value:string):bigint|null {
 const s=value.trim().replace(',','.');
 if(!/^\d{1,16}(\.\d{1,2})?$/.test(s))return null;
 const [whole,fraction='']=s.split('.');return BigInt(whole)*BigInt(100)+BigInt(fraction.padEnd(2,'0'));
}
export function decimal(value:bigint){return `${value/BigInt(100)}.${(value%BigInt(100)).toString().padStart(2,'0')}`;}
export function displayMoney(value:string,locale:string){const n=cents(value);if(n===null)return '—';const separator=locale==='en'?',':' ';return (n/BigInt(100)).toString().replace(/\B(?=(\d{3})+(?!\d))/g,separator)+(n%BigInt(100)?(locale==='en'?'.':',')+(n%BigInt(100)).toString().padStart(2,'0'):'');}
export function cashChange(received:string,due:string){const a=cents(received),b=cents(due);return a!==null&&b!==null&&a>b?decimal(a-b):'0.00';}
export function cashShortcuts(due:string,currency:'CDF'|'USD'){
 const balance=cents(due);if(balance===null||balance<=BigInt(0))return [];
 const unit=currency==='CDF'?BigInt(100000):BigInt(100);
 const scale=BigInt(10)**BigInt(Math.max(0,(balance/unit).toString().length-2));
 const denominations=[1,2,5,10,20,50,100].map(value=>BigInt(value)*unit*scale);
 return denominations.filter(value=>value>balance&&value/BigInt(100)<=BigInt('999999999999999')).slice(0,2).map(decimal);
}
export function sameCounterChoice(a:{item_ref:string;portion_key?:string;extra_keys?:string[];note?:string;plate:string;quantity?:number},b:typeof a){return a.quantity!==undefined&&b.quantity!==undefined&&a.item_ref===b.item_ref&&a.plate===b.plate&&(a.portion_key??'')===(b.portion_key??'')&&(a.note??'')===(b.note??'')&&JSON.stringify([...(a.extra_keys??[])].sort())===JSON.stringify([...(b.extra_keys??[])].sort());}
