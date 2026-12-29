import Image from "next/image";
import {HomeCity,MarketDirectory} from "./market-directory";
import Link from "next/link";
import {SpaceIcon} from '../shida/account-space-icon';
import {medaDiscoveryCopy} from '../../lib/meda-discovery-copy';
import { Suspense } from "react";
import { OFFICIAL_CHANNELS, SHIDA_SLOGAN } from "../../lib/brand";
import { discoveryCities, discoveryCopy, discoveryMarkets, discoveryPath, type DiscoveryLocale } from "../../lib/discovery-copy";
import { BriefcaseIcon, CarIcon, HomeIcon, StoreIcon, ToolsIcon } from "../icons";
import { DiscoveryIllustration } from "./discovery-illustration";
import { DiscoveryListings } from "./shida-discovery-listings";
import "./shida-discovery.css";
import { registrationCopy } from "../../lib/registration/copy";

function BedIcon(){
 return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 21v-8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8M3 18h18M5 11V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v5M12 4v7"/></svg>;
}
function FoodIcon(){return <SpaceIcon name="restaurant"/>}
const icons = [BriefcaseIcon, ToolsIcon, StoreIcon, HomeIcon, BedIcon, FoodIcon, CarIcon];
export function ShidaPage({ locale }: { locale: DiscoveryLocale }) {
  const t = discoveryCopy[locale];
  return <div className="discovery container" lang={locale}>
    <section className="discovery-hero" aria-labelledby="discovery-title">
      <div className="discovery-welcome">
        <div>
          <h1 id="discovery-title"><span className="guest-slogan" lang="ln" aria-label={SHIDA_SLOGAN}>{SHIDA_SLOGAN.split("? ")[0]}?<strong>{SHIDA_SLOGAN.split("? ")[1]}</strong></span><span id="personal-welcome"/></h1>
          <p className="guest-slogan">{t.intro}</p>
          <HomeCity/>
        </div>
        <Image src="/shida/okapi.webp" alt="" width={611} height={416} unoptimized loading="eager" className="okapi"/>
      </div>
      <form className="discovery-search" action="/shida/find/" method="get" role="search">
        <input type="hidden" name="locale" value={locale}/>
        <label><span>{t.market}</span><select name="market" defaultValue="emplois">{discoveryMarkets.slice(0, 6).map((market, i) => <option value={market} key={market}>{t.labels[i]}</option>)}</select></label>
        <label className="discovery-query"><SpaceIcon name="search"/><span>{t.query}</span><input name="query" placeholder={t.query} type="search" maxLength={120}/></label>
        <label><span>{t.city}</span><input id="home-city" name="city" list="discovery-cities" placeholder={t.anywhere} maxLength={120}/></label>
        <datalist id="discovery-cities">{discoveryCities.map(city => <option key={city} value={city}/>)}</datalist>
        <button type="submit" aria-label={t.search}><span>{t.search}</span><span aria-hidden="true">→</span></button>
      </form>
    </section>
    <MarketDirectory locale={locale}>
      <nav className="discovery-categories" aria-label={t.explore}>{([2,0,7,1,3,4,5,6] as const).map(i=>{
        if(i===7)return <Link key="meda" prefetch={false} data-market="meda" href={discoveryPath(locale,'/shida/meda')}><span className="discovery-icon"><SpaceIcon name="meda"/></span><strong>Meda</strong><small>{medaDiscoveryCopy[locale].home}</small></Link>;
        const market=discoveryMarkets[i],Icon=icons[i];
        return <Link prefetch={false} data-market={market} id={market==="emplois"?"employment":market==="appartements"?"housing":market} href={discoveryPath(locale,"/shida/"+market)} key={market}>
          <span className="discovery-icon"><Icon/></span><strong>{t.labels[i]}</strong><small>{t.hints[i]}</small>
        </Link>;
      })}</nav>
    </MarketDirectory>
    <section className="discovery-listings" aria-labelledby="discovery-listings-title" id="stories"><h2 id="discovery-listings-title">{t.recent}</h2>
      <Suspense fallback={<div className="discovery-loading" role="status">{t.loading}</div>}><DiscoveryListings locale={locale}/></Suspense>
    </section>
    <section className="discovery-entries" aria-label="SHIDA École & Business">
      <article id="school"><DiscoveryIllustration kind="school"/><div><h2>{t.school}</h2><p>{t.schoolBody}</p><Link prefetch={false} href={discoveryPath(locale, "/shida/ecole")}>{t.schoolAction}</Link></div></article>
      <article id="business"><DiscoveryIllustration kind="business"/><div><h2>{t.business}</h2><p>{t.businessBody}</p><a href={`https://business.nihiloba.com/?lang=${locale}`}>{t.businessAction}</a></div></article>
    </section>
    <div className="discovery-account-note"><a href={process.env.NEXT_PUBLIC_SHIDA_WEB_REGISTRATION_ENABLED === "true" ? `${locale === "en" ? "" : `/${locale}`}/shida/register/` : OFFICIAL_CHANNELS.whatsapp}>{process.env.NEXT_PUBLIC_SHIDA_WEB_REGISTRATION_ENABLED === "true" ? registrationCopy[locale].title : t.join}</a></div>
    <p className="discovery-story-link"><Link prefetch={false} href={locale === "en" ? "/about/shida" : "/fr/about/shida"}>{t.story}</Link></p>
  </div>;
}
