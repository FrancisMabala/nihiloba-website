import type {ServiceLocale as Locale} from "../../lib/services-i18n";
import type {WenzeFulfillment} from "../../types/shida-public";
import {paymentText} from "../../lib/wenze-payment-copy";

const copy={
  en:{title:"Payment methods",cash:"Cash at handover",seller:"Accepted by seller; paid directly outside SHIDA"},
  fr:{title:"Moyens de paiement",cash:"Paiement en espèces lors de la remise de l’article",seller:"Accepté par le vendeur ; paiement direct hors de SHIDA"},
  ln:{title:"Ndenge ya kofuta",cash:"Mbongo ya maboko ntango ozwi eloko",seller:"Motɛki andimaka yango; futa ye mbala moko libanda ya SHIDA"},
  sw:{title:"Njia za malipo",cash:"Pesa taslimu unapopokea bidhaa",seller:"Muuzaji anakubali; unamlipa moja kwa moja nje ya SHIDA"},
} as const;

export function WenzePaymentSummary({locale,fulfillment,cashFlow,heading}:{locale:Locale;fulfillment:WenzeFulfillment;cashFlow:boolean;heading?:string}){
  const accepted=[...new Set(fulfillment.accepted_payment_methods??[])].filter(method=>["cash","mobile_money","other"].includes(method));
  if(!cashFlow&&!accepted.length)return null;
  const t=copy[locale];
  return <section className="wzp-payment-summary" aria-label={heading??t.title}>
    <strong>{heading??t.title}</strong>
    {cashFlow&&<p><span aria-hidden="true">◉</span> {paymentText(locale,"cash")} · {t.cash}</p>}
    {accepted.filter(method=>method!=="cash"||!cashFlow).map(method=><p key={method}>{paymentText(locale,method)} <small>· {t.seller}</small></p>)}
  </section>;
}
