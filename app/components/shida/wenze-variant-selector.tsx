"use client";

import { useState } from "react";
import type { ServiceLocale as Locale } from "../../lib/services-i18n";
import {marketplaceDiscoveryCopy} from "../../lib/marketplace-discovery-copy";
import {wenzeCartCopy} from "./wenze-cart-copy";
import { safePublicActionUrl } from "../../lib/safe-public-url";
import type { WenzeProductVariant } from "../../types/shida-public";
import {WenzeProposalEntry,type ProposalEntryTerms} from "./wenze-proposal-entry";
import { WenzeCartActions } from "./wenze-cart-actions";

export const WENZE_VARIANT_CHIP_LIMIT = 8;

const extraLabels=(locale:'ln'|'sw')=>{const d=marketplaceDiscoveryCopy[locale],c=wenzeCartCopy[locale];return {size:d.size,shoe_size:d.shoe_size,storage:d.storage,volume:d.volume,other:d.other,sold:c.soldOut,choose:c.chooseOption,unavailable:c.invalidVariant,buy:c.buyNow};};
const labels = {
  ln:extraLabels('ln'),sw:extraLabels('sw'),
  en: { size: "Size", shoe_size: "Shoe size", storage: "Storage", volume: "Volume", other: "Option", sold: "Sold out", choose: "Select an option first.", unavailable: "This option cannot be opened on SHIDA right now.", buy: "Buy on SHIDA" },
  fr: { size: "Taille", shoe_size: "Pointure", storage: "Capacité", volume: "Volume", other: "Option", sold: "Épuisé", choose: "Choisissez d’abord une option.", unavailable: "Cette option ne peut pas être ouverte sur SHIDA pour le moment.", buy: "Acheter sur SHIDA" },
} as const;

export function variantTypeLabel(type: string | null, locale: Locale) {
  return labels[locale][type as keyof typeof labels.en] || labels[locale].other;
}

const colorNames=new Set(['black','white','red','blue','green','yellow','brown','grey','gray','noir','blanc','rouge','bleu','vert','jaune','marron','gris','nyei','pembe','nyekundu','bluu','kijani','njano','kahawia']);
function selectionLabel(type:string|null,locale:Locale,variants:WenzeProductVariant[]){
  if(type==='option'&&variants.length&&variants.every(variant=>colorNames.has(variant.label.trim().toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''))))
    return {en:'Colour',fr:'Couleur',ln:'Langi',sw:'Rangi'}[locale];
  return variantTypeLabel(type,locale);
}

export function variantPurchaseUrl(variant: WenzeProductVariant | null) {
  return variant && variant.is_available && variant.available_stock !== 0
    ? safePublicActionUrl(variant.buy_url)
    : null;
}

export function WenzeVariantSelector({ variants, type, l: locale, productReference, priceNegotiable = false, allowAdvertisedPrice = false, directUnavailable = false, storeReference, proposalTerms }: { variants: WenzeProductVariant[]; type: string | null; l: Locale; productReference?: string; priceNegotiable?: boolean; allowAdvertisedPrice?: boolean; directUnavailable?: boolean; storeReference?:string; proposalTerms?: ProposalEntryTerms }) {
  const [selected, setSelected] = useState("");
  const t = labels[locale];
  const available = (variant: WenzeProductVariant) => variant.is_available && variant.available_stock !== 0;
  const eligible = variants.filter(available);
  const selectedVariant = eligible.length === 1 ? eligible[0]
    : eligible.find(variant => variant.public_ref === selected) ?? null;
  const prompt = eligible.length ? t.choose : t.sold;
  const purchaseUrl = variantPurchaseUrl(selectedVariant);
  const label=selectionLabel(type,locale,variants);

  return <div className="wenze-variant-selector">
    <fieldset><legend>{label}</legend>
      {variants.length <= WENZE_VARIANT_CHIP_LIMIT
        ? <div className="wenze-variant-chips">{variants.map((variant) => <button type="button" key={variant.public_ref} disabled={!available(variant)} aria-pressed={selectedVariant?.public_ref === variant.public_ref} onClick={() => setSelected(variant.public_ref)}>{variant.label}{!available(variant) && <small>{t.sold}</small>}</button>)}</div>
        : <select aria-label={label} value={selectedVariant?.public_ref ?? ""} onChange={(event) => setSelected(event.target.value)}><option value="">—</option>{variants.map((variant) => <option key={variant.public_ref} value={variant.public_ref} disabled={!available(variant)}>{variant.label}{!available(variant) ? ` — ${t.sold}` : ""}</option>)}</select>}
    </fieldset>
    {proposalTerms?<>{allowAdvertisedPrice&&productReference&&<WenzeCartActions locale={locale} productReference={productReference} storeReference={storeReference} variantReference={selectedVariant?.public_ref??null} disabled={!selectedVariant} allowAdvertisedPrice/>}
      <WenzeProposalEntry terms={proposalTerms} variant={selectedVariant?.public_ref} locale={locale} disabled={!selectedVariant}/>
      {!selectedVariant&&<p className="wenze-variant-prompt" role="status">{prompt}</p>}</>:priceNegotiable
      ? allowAdvertisedPrice&&productReference
        ? <><WenzeCartActions locale={locale} productReference={productReference} storeReference={storeReference} variantReference={selectedVariant?.public_ref??null} disabled={!selectedVariant} negotiationUrl={purchaseUrl} allowAdvertisedPrice/>{!selectedVariant&&<p className="wenze-variant-prompt" role="status">{prompt}</p>}</>
        : purchaseUrl
        ? <WenzeCartActions locale={locale} productReference={productReference ?? "negotiation"} negotiationUrl={purchaseUrl}/>
        : <><button className="button button-primary wenze-buy-button" type="button" disabled>{t.buy}</button><p className="wenze-variant-prompt" role="status">{selectedVariant ? t.unavailable : prompt}</p></>
      : productReference
        ? <><WenzeCartActions locale={locale} productReference={productReference} storeReference={storeReference} variantReference={selectedVariant?.public_ref ?? null} disabled={!selectedVariant}/>{!selectedVariant && <p className="wenze-variant-prompt" role="status">{prompt}</p>}</>
        : purchaseUrl&&!directUnavailable
          ? <a className="button button-primary wenze-buy-button" href={purchaseUrl} target="_blank" rel="noopener noreferrer">{t.buy}</a>
          : <><button className="button button-primary wenze-buy-button" type="button" disabled>{t.buy}</button><p className="wenze-variant-prompt" role="status">{selectedVariant ? t.unavailable : prompt}</p></>}
  </div>;
}
