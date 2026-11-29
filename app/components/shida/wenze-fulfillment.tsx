import type { ServiceLocale as Locale } from "../../lib/services-i18n";
import type { WenzeFulfillment } from "../../types/shida-public";

const copy = {
  en: { pickup: "Pickup available", pickupCompact: "Pickup available", delivery: "Delivery available", free: "Free delivery", areas: "Delivery areas", communes: "Communes served" },
  fr: { pickup: "Retrait en boutique", pickupCompact: "Retrait disponible", delivery: "Livraison disponible", free: "Livraison gratuite", areas: "Zones de livraison", communes: "Communes desservies" },
  ln:{pickup:"Zwá na butiki",pickupCompact:"Okoki kozwa yango",delivery:"Bakoki komemela yo",free:"Komema ofele",areas:"Bisika ya komema",communes:"Bakomine oyo basalelaka"},
  sw:{pickup:"Chukua dukani",pickupCompact:"Unaweza kuchukua",delivery:"Uwasilishaji unapatikana",free:"Uwasilishaji bila malipo",areas:"Maeneo ya kupeleka",communes:"Manispaa zinazohudumiwa"},
} as const;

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
      {pickup && <li><span aria-hidden="true">📍</span> {compact ? t.pickupCompact : t.pickup}</li>}
      {delivery && <li><span aria-hidden="true">🚚</span> {deliveryLabel}</li>}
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
  return <div className="wenze-delivery-areas">
    <strong>{city?.toLowerCase() === "kinshasa" ? t.communes : t.areas}</strong>
    <div>{areas.map((area) => <span key={area}>{area}</span>)}</div>
  </div>;
}
