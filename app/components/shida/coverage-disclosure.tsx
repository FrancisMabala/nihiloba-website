import './coverage-disclosure.css';

/** Present public delivery coverage without splitting place names across chips. */
export function CoverageDisclosure({items,label,showLabel,locale,collapsible=false}:{items:readonly string[];label:string;showLabel:string;locale:string;collapsible?:boolean}){
 const places=<ul className="shida-coverage-list">{items.map((item,index)=><li key={`${item}-${index}`}>{item}</li>)}</ul>;
 if(!collapsible)return <div className="shida-coverage"><strong>{label}</strong>{places}</div>;
 return <details className="shida-coverage shida-coverage-disclosure"><summary><strong>{new Intl.NumberFormat(locale).format(items.length)} {label.toLocaleLowerCase(locale)}</strong><span>{showLabel}</span></summary>{places}</details>;
}
