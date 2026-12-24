import {Schema} from "./public-schema";
import {canonicalPath,origin} from "../../lib/public-discovery";
import Link from "next/link";
import type { ServiceLocale as Locale } from "../../lib/services-i18n";

const availabilityLabels: Record<Locale, Record<string, string>> = {
  en: { AVAILABLE: "Available", RENTED: "Rented", INACTIVE: "Unavailable", UNAVAILABLE: "Unavailable" },
  ln: {AVAILABLE:"Ezali",RENTED:"Efutami",INACTIVE:"Ezali te",UNAVAILABLE:"Ezali te"},
  sw: {AVAILABLE:"Inapatikana",RENTED:"Imekodishwa",INACTIVE:"Haipatikani",UNAVAILABLE:"Haipatikani"},
  fr: { AVAILABLE: "Disponible", RENTED: "Loué", INACTIVE: "Indisponible", UNAVAILABLE: "Indisponible" },
};

export function availabilityLabel(state: string | null, locale: Locale): string | null {
  if (!state) return null;
  return availabilityLabels[locale][state.trim().toUpperCase()] ?? null;
}

export function AvailabilityBadge({ state, locale }: { state: string | null; locale: Locale }) {
  const label = availabilityLabel(state, locale);
  if (!label) return null;
  return <span className="marketplace-status" data-availability={state?.toLowerCase()}>{label}</span>;
}

export type BreadcrumbItem = { label: string; href?: string };

export function MarketplaceBreadcrumb({ label, items, structured=false, context='detail' }: { label: string; items: BreadcrumbItem[]; structured?:boolean; context?:'landing'|'detail' }) {
  if(context==='landing')return null;
  return <nav className="marketplace-breadcrumb" aria-label={label}>
    {structured && items.length>1&&items.slice(0,-1).every(item=>item.href?.startsWith("/")&&!/[?#]/.test(item.href))&&
      <Schema data={{"@type":"BreadcrumbList",itemListElement:items.map(({label,href},i)=>({
        "@type":"ListItem",position:i+1,name:label,...(href?{item:origin+canonicalPath(href)}:{})
      }))}}/>}
    <ol>{items.map((item, index) => <li key={`${item.label}-${index}`}>
      {item.href ? <Link href={item.href}>{item.label}</Link> : <span aria-current={index === items.length - 1 ? "page" : undefined}>{item.label}</span>}
    </li>)}</ol>
  </nav>;
}

export function MarketplaceSectionBreadcrumb({ locale, current }: { locale: Locale; current: string }) {
  return <MarketplaceBreadcrumb
    context="landing"
    label={({en:"Breadcrumb",fr:"Fil d’Ariane",ln:"Nzela ya lokasa",sw:"Njia ya ukurasa"})[locale]}
    items={[{ label: "SHIDA", href: locale === "en" ? "/shida" : `/${locale}/shida` }, { label: current }]}
  />;
}

export type MarketplaceFact = { label: string; value: string };

export function MarketplaceFacts({ facts }: { facts: MarketplaceFact[] }) {
  if (!facts.length) return null;
  return <dl className="marketplace-facts-row">{facts.map((fact) => <div key={fact.label}>
    <dt>{fact.label}</dt><dd>{fact.value}</dd>
  </div>)}</dl>;
}
