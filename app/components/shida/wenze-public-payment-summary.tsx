import type {ServiceLocale as Locale} from "../../lib/services-i18n";
import type {WenzeFulfillment} from "../../types/shida-public";
import {paymentText} from "../../lib/wenze-payment-copy";

const copy={
  en:{title:"Payment methods",direct:"Payments go directly to the shop and are not verified by SHIDA."},
  fr:{title:"Moyens de paiement",direct:"Paiements directs auprès de la boutique, non vérifiés par SHIDA."},
  ln:{title:"Ndenge ya kofuta",direct:"Okofuta butiki mbala moko; SHIDA etalaka te soki ofuti."},
  sw:{title:"Njia za malipo",direct:"Malipo huenda moja kwa moja dukani na hayathibitishwi na SHIDA."},
} as const;

function PaymentIcon({method}:{method:string}){return method==='mobile_money'
  ?<svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 18h4"/></svg>
  :<svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M5 8h2m10 8h2"/></svg>}

export function WenzePaymentSummary({locale,fulfillment,cashFlow,heading,directNotice=false}:{locale:Locale;fulfillment:WenzeFulfillment;cashFlow:boolean;heading?:string;directNotice?:boolean}){
  const accepted=[...new Set(fulfillment.accepted_payment_methods??[])].filter(method=>["cash","mobile_money","other"].includes(method));
  const methods=cashFlow?["cash",...accepted.filter(method=>method!=="cash")]:accepted;
  if(!methods.length)return null;
  const t=copy[locale];
  return <section className="wzp-payment-summary" aria-label={heading??t.title}>
    <strong>{heading??t.title}</strong>
    <ul>{methods.map(method=><li key={method}><PaymentIcon method={method}/>{paymentText(locale,method)}</li>)}</ul>
    {directNotice&&<p className="wzp-payment-direct-note">{t.direct}</p>}
  </section>;
}
