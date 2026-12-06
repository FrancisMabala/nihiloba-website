import type { ServiceLocale as Locale } from "../../lib/services-i18n";
import type { WenzeFulfillment } from "../../types/shida-public";

const copy = {
  en: { pickup: "Pickup available", pickupCompact: "Pickup available", delivery: "Delivery available", free: "Free delivery", areas: "Delivery areas", communes: "Communes served", show:"View areas" },
  fr: { pickup: "Retrait en boutique", pickupCompact: "Retrait disponible", delivery: "Livraison disponible", free: "Livraison gratuite", areas: "Zones de livraison", communes: "Communes desservies", show:"Voir les communes" },
  ln:{pickup:"Zwá na butiki",pickupCompact:"Okoki kozwa yango",delivery:"Bakoki komemela yo",free:"Komema ofele",areas:"Bisika ya komema",communes:"Bakomine oyo basalelaka",show:"Tala bisika"},
  sw:{pickup:"Chukua dukani",pickupCompact:"Unaweza kuchukua",delivery:"Uwasilishaji unapatikana",free:"Uwasilishaji bila malipo",areas:"Maeneo ya kupeleka",communes:"Manispaa zinazohudumiwa",show:"Tazama maeneo"},
} as const;

function FulfillmentIcon({kind}:{kind:'pickup'|'delivery'}){return kind==='pickup'
  ?<svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M12 22s8-7 8-13a8 8 0 1 0-16 0c0 6 8 13 8 13Z"/><circle cx="12" cy="9" r="2.5"/></svg>
  :<svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M2 5h12v12H2zM14 9h4l4 4v4h-8z"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg>}

function deliveryFee(fee: string | null, currency: string | null, locale: Locale) {
  if (!fee) return null;
  const trimmed = fee.trim();
  const amount = /^\d+(?:\.\d+)?$/.test(trimmed)
    ? new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(Number(trimmed))
    : trimmed;
  return `${amount}${currency ? ` ${currency}` : ""}`;
}

export function WenzeFulfillmentInfo({ fulfillment, locale, city, compact = false }: {
  fulfillment: WenzeFulfillment;
  locale: Locale;
  city: string | null;
  compact?: boolean;
}) {
  const t = copy[locale];
  const pickup = fulfillment.methods.includes("pickup");
  const delivery = fulfillment.methods.includes("delivery");
  const fee = fulfillment.delivery?.fee_type === "fixed"
    ? deliveryFee(fulfillment.delivery.fee, fulfillment.delivery.currency, locale)
    : null;
  const deliveryLabel = fulfillment.delivery?.fee_type === "free"
    ? t.free
    : fee
      ? `${{en:"Delivery:",fr:"Livraison :",ln:"Komema:",sw:"Uwasilishaji:"}[locale]} ${fee}`
      : t.delivery;
  const areas = fulfillment.delivery?.areas ?? [];

  if (!pickup && !delivery) return null;
  return <div className={`wenze-fulfillment${compact ? " wenze-fulfillment-compact" : ""}`}>
    <ul>
      {pickup && <li><FulfillmentIcon kind="pickup"/> {compact ? t.pickupCompact : t.pickup}</li>}
      {delivery && <li><FulfillmentIcon kind="delivery"/> {deliveryLabel}</li>}
    </ul>
    {!compact && fulfillment.estimates && <div>{fulfillment.estimates.preparation && <p>{locale === "fr" ? "Préparation estimée" : "Estimated preparation"}: {fulfillment.estimates.preparation}</p>}{delivery && fulfillment.estimates.delivery && <p>{locale === "fr" ? "Livraison estimée" : "Estimated delivery"}: {fulfillment.estimates.delivery}</p>}</div>}
    {!compact && delivery && areas.length > 0 && <div className="wenze-delivery-areas">
      <strong>{city?.toLowerCase() === "kinshasa" ? t.communes : t.areas}</strong>
      <div>{areas.map((area) => <span key={area}>{area}</span>)}</div>
    </div>}
  </div>;
}

export function WenzeDeliveryAreas({ fulfillment, locale, city }: {
  fulfillment: WenzeFulfillment;
  locale: Locale;
  city: string | null;
}) {
  const areas = fulfillment.delivery?.areas ?? [];
  if (!fulfillment.methods.includes("delivery") || areas.length === 0) return null;
  const t = copy[locale];
  const label=city?.toLowerCase()==="kinshasa"?t.communes:t.areas;
  const list=<div>{areas.map((area) => <span key={area}>{area}</span>)}</div>;
  return <div className="wenze-delivery-areas">
    {areas.length>6?<details><summary><strong>{areas.length} {label.toLowerCase()}</strong> · {t.show}</summary>{list}</details>
      :<><strong>{label}</strong>{list}</>}
  </div>;
}
