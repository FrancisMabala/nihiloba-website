import productCategories from '../../lib/wenze-product-categories.json';
import type {ServiceLocale as Locale} from '../../lib/services-i18n';
import {safePublicWebsiteUrl} from '../../lib/safe-public-url';
import type {WenzeProduct,WenzeStoreSummary,WenzeStoreType} from '../../types/shida-public';
import {marketplaceLanguagePath} from '../../lib/marketplace-navigation';
import {marketplacePath,publicLocation} from './marketplace';
import type {ProposalEntryTerms} from './wenze-proposal-entry';
const baseCopy={en:{intro:"Discover shops and products available through SHIDA.",search:"Search shops...",city:"City",area:"Area",category:"Category",all:"All categories",apply:"Search",empty:"No Wenze shops are available for this search.",products:"Products",noProducts:"This shop does not have any products available yet.",details:"View shop",viewProduct:"View product",buy:"Buy on SHIDA",open:"Open on SHIDA",neg:"Negotiable",fixed:"Fixed price",stockOne:"available",stockMany:"available",address:"Address",landmark:"Landmark",commune:"Commune",quartier:"Neighbourhood",location:"Store information",fulfillment:"Delivery and ordering",more:"Show more",less:"Show less",image:"Image unavailable"},fr:{intro:"Découvrez des boutiques et produits disponibles sur SHIDA.",search:"Rechercher une boutique...",city:"Ville",area:"Zone",category:"Catégorie",all:"Toutes les catégories",apply:"Rechercher",empty:"Aucune boutique Wenze n’est disponible pour cette recherche.",products:"Produits",noProducts:"Cette boutique n’a pas encore de produits disponibles.",details:"Voir la boutique",viewProduct:"Voir le produit",buy:"Acheter sur SHIDA",open:"Ouvrir sur SHIDA",neg:"Prix négociable",fixed:"Prix fixe",stockOne:"disponible",stockMany:"disponibles",address:"Adresse",landmark:"Repère",commune:"Commune",quartier:"Quartier",location:"Informations sur la boutique",fulfillment:"Livraison et commande",more:"Afficher plus",less:"Afficher moins",image:"Image indisponible"}}as const;
export const copy={...baseCopy,
 ln:{noProducts:"Butiki oyo ezali naino na biloko te.",buy:"Somba na SHIDA",open:"Fungola na SHIDA",address:"Adresi",landmark:"Elembo ya esika",commune:"Komine",quartier:"Kartye",location:"Makambo ya butiki",fulfillment:"Komema mpe kosɛnga biloko",more:"Lakisa mingi",less:"Lakisa moke",intro:"Luka baboutique mpe biloko na SHIDA.",search:"Luka boutique",city:"Engumba",area:"Esika",category:"Lolenge",all:"Nyonso",apply:"Luka",empty:"Boutique ekokani na boluki ezali te.",products:"Biloko",details:"Tala boutique",viewProduct:"Tala eloko",neg:"Ntalo ekoki kosololama",fixed:"Ntalo ebongwani te",stockOne:"ezali",stockMany:"ezali",image:"Elilingi ezali te"},
 sw:{noProducts:"Bado hakuna bidhaa katika duka hili.",buy:"Nunua kwenye SHIDA",open:"Fungua kwenye SHIDA",address:"Anwani",landmark:"Alama ya eneo",commune:"Manispaa",quartier:"Mtaa",location:"Maelezo ya duka",fulfillment:"Uwasilishaji na kuagiza",more:"Onyesha zaidi",less:"Onyesha machache",intro:"Gundua maduka na bidhaa kwenye SHIDA.",search:"Tafuta duka",city:"Mji",area:"Eneo",category:"Aina",all:"Zote",apply:"Tafuta",empty:"Hakuna duka linalolingana na utafutaji.",products:"Bidhaa",details:"Tazama duka",viewProduct:"Tazama bidhaa",neg:"Bei inajadiliwa",fixed:"Bei maalumu",stockOne:"ipo",stockMany:"zipo",image:"Picha haipatikani"}
};

export function label(code:string|null,l:Locale){return productCategories.find(row=>row.code===code)?.labels[l]??null}
function localizedWenzePath(url:string|null,l:Locale,fallback:string){
 const safe=safePublicWebsiteUrl(url);
 const path=safe?new URL(safe,"https://nihiloba.com").pathname.replace(/^\/(en|fr|ln|sw)(?=\/)/,""):fallback;
 return marketplaceLanguagePath(path.startsWith("/shida/wenze/")?path:fallback,l);
}
export function productPath(l:Locale,p:WenzeProduct){return localizedWenzePath(p.public_detail_url,l,`/shida/wenze/products/${encodeURIComponent(p.slug||p.public_ref)}`)}
export function storePath(l:Locale,s:WenzeStoreSummary){
 if(s.selling_mode==="individual")return marketplacePath(l,`/shida/wenze/${encodeURIComponent(s.public_ref)}`);
 return localizedWenzePath(s.public_detail_url,l,`/shida/wenze/${encodeURIComponent(s.slug||s.public_ref)}`);
}
export function wenzeStoreTypeLabel(type:WenzeStoreType|null|undefined,l:Locale){const labels={en:{online_only:"Online shop",online_and_physical:"Online and physical shop",unknown:"Shop"},fr:{online_only:"Boutique en ligne",online_and_physical:"Boutique en ligne et physique",unknown:"Boutique"},ln:{online_only:"Boutique ya internet",online_and_physical:"Boutique ya internet mpe ya esika",unknown:"Boutique"},sw:{online_only:"Duka la mtandaoni",online_and_physical:"Duka la mtandaoni na dukani",unknown:"Duka"}};return labels[l][type||"unknown"]??labels[l].unknown;}

export function hasPhysicalStore(s:WenzeStoreSummary){return s.store_type==="online_and_physical";}
export function wenzePrice(price:string|null,currency:string|null,locale:Locale="en"){if(price && /^\d+(\.\d{1,2})?$/.test(price.trim()) && Number.isSafeInteger(Math.round(Number(price)*100)))return `${new Intl.NumberFormat(locale==="ln"?"fr-CD":locale==="sw"?"sw-CD":locale,{maximumFractionDigits:2}).format(Number(price))}${currency?` ${currency}`:""}`;if(!price)return null;const amount=price.trim(),embedded=amount.match(/^(.*?)(CDF|USD|EUR)$/i);if(embedded)return `${embedded[1].trim()} ${embedded[2].toUpperCase()}`;return `${amount}${currency?` ${currency}`:""}`.trim()}
export function cardLocation(s:WenzeStoreSummary){if(!hasPhysicalStore(s))return "";return s.city?.toLowerCase()==="kinshasa"?publicLocation(s.commune,s.city):publicLocation(s.area||s.quartier,s.city)}
export function proposalTerms(p:WenzeProduct):ProposalEntryTerms|undefined{
 const store=p.store;
 if(store?.selling_mode==='individual'&&p.individual_proposal_available===true&&p.price_negotiable&&p.available_stock!==0&&p.price&&(p.currency==='CDF'||p.currency==='USD'))return {store:store.public_ref,product:p.public_ref,price:p.price,currency:p.currency};
}
