import {Schema,business} from "./public-schema";
import {testMarketplaceToken} from "../../services/shida/test-marketplace-server";
import {compactMarketplaceCopy} from "../../lib/compact-marketplace-copy";
import {MarketplaceSearchSubmit} from "./marketplace-search-submit";
import {MarketplaceWelcome} from "./marketplace-welcome";
import {SpaceIcon} from "./account-space-icon";
import {ActiveSearchFilters} from "./active-search-filters";
import {marketplaceDiscoveryCopy} from "../../lib/marketplace-discovery-copy";
import { StayTravelHero, StayTravelInvitation, stayTravelCopy } from "./stay-travel-discovery";
import { propertyDiscoveryCopy } from "./property-discovery-copy";
import { hotelSearchQuery, type HotelSearch } from "../../lib/hotel-search";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ServiceLocale as Locale } from "../../lib/services-i18n";
import { safePublicImageUrl } from "../../lib/safe-public-url";
import { apartmentSearchQuery, getApartment, getApartmentOwner, getApartments, getHotel, getHotels, ShidaApiError } from "../../services/shida/public-client";
import type { ApartmentSearch } from "../../types/shida-public";
import { apartmentPropertyTypes } from "../../types/shida-public";
import { ApartmentFilters, ApartmentOwnerProfile, ApartmentPagination, hasApartmentSearch } from "./apartment-marketplace";
import { ApartmentCard, ApartmentDetail, HotelCard, HotelDetail, marketplacePath, MarketplaceState, propertyTypeLabel, publicLocation } from "./marketplace";
import { marketplaceCopy } from "./marketplace-copy";
import { firstHotelRoomImage } from "./hotel-room-images";

import { searchTitle } from "../../lib/marketplace-search";

function marketplaceMetadata(locale: Locale, kind: "apartments" | "hotels"): Metadata {
  const t = marketplaceCopy[locale];
  const isApartments = kind === "apartments";
  const path = isApartments ? "/shida/appartements" : "/shida/hotels";
  const title = searchTitle(locale,kind);
  const description = isApartments ? t.apartmentIntro : t.hotelIntro;
  return {
    title, description,
    alternates: { canonical: marketplacePath(locale, path), languages: { en: path, fr: `/fr${path}`, ln:`/ln${path}`,sw:`/sw${path}`, "x-default": path } },
    openGraph: { title, description, url: marketplacePath(locale, path), images: [{ url: "/NIHILOBA_logo.png", width: 1536, height: 1024, alt: "NIHILOBA" }] },
  };
}

export function apartmentCollectionMetadata(locale: Locale): Metadata { return marketplaceMetadata(locale, "apartments"); }
export function hotelCollectionMetadata(locale: Locale): Metadata { return marketplaceMetadata(locale, "hotels"); }

function unavailable(error: unknown): boolean {
  return error instanceof ShidaApiError && error.kind !== "not-found";
}

export async function ApartmentCollectionPage({ locale, search = {} }: { locale: Locale; search?: ApartmentSearch }) {
  const t = marketplaceCopy[locale], d = propertyDiscoveryCopy[locale].apartments;
  const path = marketplacePath(locale, "/shida/appartements");
  let listings;
  try { listings = await getApartments({ ...search, page: search.page ?? 1, page_size: search.page_size ?? 12 }); }
  catch (error) { if (!unavailable(error)) throw error; }
  const welcome=listings?.total===0&&!hasApartmentSearch(search)&&(search.page??1)===1;
  const types = listings?.filters.property_types ?? [...apartmentPropertyTypes];
  return <div className="marketplace-public apartment-public"><div className="container">
    <StayTravelHero kind="apartments" title={t.apartments} locale={locale}/>
    <section id="apartment-discovery" aria-labelledby="apartment-results-title">
      <ApartmentFilters locale={locale} search={search} propertyTypes={types}/>
      <nav className="mp-chips" aria-label={t.propertyType}><Link href={`${path}${apartmentSearchQuery({...search,property_type:undefined,page:1})}`} aria-current={!search.property_type?"page":undefined}>{d.all}</Link>{types.map(type=><Link key={type} href={`${path}${apartmentSearchQuery({...search,property_type:type,page:1})}`} aria-current={search.property_type===type?"page":undefined}>{propertyTypeLabel(type,locale)}</Link>)}</nav>
      <div className="mp-results-heading"><h2 id="apartment-results-title">{d.results}</h2>{listings&&<p className="marketplace-result-count" role="status">{listings.total} {listings.total===1?t.result:t.results}</p>}</div>
      {listings ? <>
        {listings.items.length > 0
          ? <div className="marketplace-grid">{listings.items.map(listing=><ApartmentCard key={listing.public_ref} listing={listing} locale={locale}/>)}</div>
          : welcome?<MarketplaceWelcome market="appartements" locale={locale}><Link className="button button-primary" href={path+"/publier/"}>{stayTravelCopy[locale].apartments.action}</Link></MarketplaceWelcome>: <div className="marketplace-empty-results"><MarketplaceState>{t.noSearchResults}</MarketplaceState><Link className="button button-secondary" href={path}>{t.resetFilters}</Link></div>}
        <ApartmentPagination locale={locale} search={search} collection={listings}/>
      </> : <><MarketplaceState>{t.unavailable}</MarketplaceState><div className="st-retry"><Link className="button button-secondary" href={`${path}${apartmentSearchQuery(search)}`}>{stayTravelCopy[locale].retry}</Link></div></>}
    </section>
    {!welcome&&<StayTravelInvitation kind="apartments" locale={locale}/>}
  </div></div>;
}

export async function HotelCollectionPage({ locale, search = {} }: { locale: Locale; search?: HotelSearch }) {
  const t = marketplaceCopy[locale], d = propertyDiscoveryCopy[locale].hotels, words=marketplaceDiscoveryCopy[locale];
  const path = marketplacePath(locale,"/shida/hotels");
  let listings;
  try { listings = await getHotels(search); }
  catch (error) { if (!unavailable(error)) throw error; }
  const items = listings?.items ?? [];
  return <div className="marketplace-public hotel-public"><div className="container">
    <StayTravelHero kind="hotels" title={t.hotels} locale={locale}/>
    <section id="hotel-discovery" aria-label={d.results}>
      <form className="mp-search" action={path} method="get" role="search" aria-label={d.search}>
        <div className="mp-search-primary"><label><span>{d.search}</span><input type="search" name="query" defaultValue={search.query} placeholder={compactMarketplaceCopy[locale].hotelSearch} maxLength={120}/></label><label><span>{t.city}</span><input name="city" defaultValue={search.city} placeholder={t.city} maxLength={120}/></label><MarketplaceSearchSubmit label={t.search}/></div>
        <details open={Boolean(search.area||search.rooms||search.rental_period)||undefined}><summary><SpaceIcon name="filters"/>{compactMarketplaceCopy[locale].filters}</summary><div className="marketplace-filter-grid">
          <label>{t.area}<input name="area" defaultValue={search.area} maxLength={120}/></label>
          <label>{words.rooms}<input type="number" name="rooms" min="1" max="100" defaultValue={search.rooms}/></label>
          <label>{words.period}<select name="rental_period" defaultValue={search.rental_period||""}><option value="">{t.any}</option><option value="night">{words.night}</option><option value="day">{words.day}</option><option value="hourly">{words.hourly}</option></select></label>
        </div><button className="button button-secondary" type="submit">{t.applyFilters}</button></details>
        <ActiveSearchFilters locale={locale} path={path} query={hotelSearchQuery(search)} labels={{query:d.search,city:t.city,area:t.area,rooms:words.rooms,rental_period:words.period}} values={{rental_period:{night:words.night,day:words.day,hourly:words.hourly}}}/>
      </form>

      <nav className="mp-chips" aria-label={words.period}>
        {(["", "night", "day", "hourly"] as const).map(period=>{
          const query=hotelSearchQuery({...search,rental_period:period||undefined});
          return <Link key={period} href={query ? path+"?"+query : path} aria-current={(search.rental_period||"")===period?"page":undefined}>
            {period?words[period]:t.any}
          </Link>;
        })}
      </nav>
      <p className="hotel-availability">{words.inventory}</p>
      {listings && (items.length>0 || !!hotelSearchQuery(search)) && <div className="mp-results-heading"><h2 id="hotel-results-title">{d.results}</h2><p role="status">{items.length} {items.length===1?d.one:d.many}</p></div>}
      {listings ? items.length>0 ? <>
        <div className="marketplace-grid">{items.map(listing=><HotelCard key={listing.public_ref} listing={listing} locale={locale}/>)}</div>
      </> : hotelSearchQuery(search) ? <MarketplaceState>{d.empty} <Link href={path}>{t.resetFilters}</Link></MarketplaceState> :
        <section className="welcome-hotels" role="status">
          <SpaceIcon name="business"/>
          <h2>{stayTravelCopy[locale].emptyHotelText}</h2>
          <p>{stayTravelCopy[locale].emptyHotel}</p>
        </section>
        : <><MarketplaceState>{t.unavailable}</MarketplaceState><div className="st-retry"><Link className="button button-secondary" href={path+(hotelSearchQuery(search)?"?"+hotelSearchQuery(search):"")}>{stayTravelCopy[locale].retry}</Link></div></>}
    </section>
    {listings && (items.length>0||!hotelSearchQuery(search)) && <StayTravelInvitation kind="hotels" locale={locale}/>}
  </div></div>;
}

export async function ApartmentDetailPage({ locale, slug }: { locale: Locale; slug: string }) {
  let listing;
  try { listing = await getApartment(slug); }
  catch (error) {
    if (error instanceof ShidaApiError && error.kind === "not-found") notFound();
    if (!unavailable(error)) throw error;
  }
  return listing ? <ApartmentDetail listing={listing} locale={locale}/> : <section className="section"><MarketplaceState>{marketplaceCopy[locale].unavailable}</MarketplaceState></section>;
}

export async function HotelDetailPage({ locale, slug }: { locale: Locale; slug: string }) {
  let listing;
  try { listing = await getHotel(slug); }
  catch (error) {
    if (error instanceof ShidaApiError && error.kind === "not-found") notFound();
    if (!unavailable(error)) throw error;
  }
  return listing ? <>
    {!await testMarketplaceToken().catch(()=>true)&&<Schema data={business("Hotel",listing,marketplacePath(locale,"/shida/hotels/"+listing.slug),listing.city,listing.country_code)}/>}
    <HotelDetail listing={listing} locale={locale}/></> : <section className="section"><MarketplaceState>{marketplaceCopy[locale].unavailable}</MarketplaceState></section>;
}

export async function ApartmentOwnerPage({ locale, owner }: { locale: Locale; owner: string }) {
  let profile;
  try { profile = await getApartmentOwner(owner); }
  catch (error) {
    if (error instanceof ShidaApiError && error.kind === "not-found") notFound();
    if (!unavailable(error)) throw error;
  }
  return profile ? <ApartmentOwnerProfile locale={locale} profile={profile}/> : <section className="section"><MarketplaceState>{marketplaceCopy[locale].unavailable}</MarketplaceState></section>;
}

function detailMetadata(locale: Locale, path: string, title: string, description: string | null, image: string | null): Metadata {
  const canonical = marketplacePath(locale, path);
  const englishPath = path;
  const frenchPath = `/fr${path}`;
  return {
    title, description: description ?? undefined,
    alternates: { canonical, languages: { en: englishPath, fr: frenchPath, ln: "/ln"+path, sw: "/sw"+path, "x-default": englishPath } },
    openGraph: { title, description: description ?? undefined, url: canonical, images: [{ url: image ?? "/NIHILOBA_logo.png", alt: title }] },
  };
}

export async function apartmentDetailMetadata(locale: Locale, slug: string): Promise<Metadata> {
  try {
    const listing = await getApartment(slug);
    const image = listing.images.map((item) => safePublicImageUrl(item.url)).find(Boolean) ?? null;
    const location = publicLocation(listing.commune, listing.city);
    const title = location ? `${listing.title} ${({fr:"à",en:"in",ln:"na",sw:"katika"})[locale]} ${location}` : listing.title;
    return detailMetadata(locale, `/shida/appartements/${listing.slug}`, title, listing.description, image);
  } catch { return { title: marketplaceCopy[locale].notFound, robots: { index: false, follow: false } }; }
}

export async function hotelDetailMetadata(locale: Locale, slug: string): Promise<Metadata> {
  try {
    const listing = await getHotel(slug);
    const image = firstHotelRoomImage(listing.room_types, listing.name);
    const location = publicLocation(listing.city, listing.country_code);
    const title = location ? `${listing.name} ${locale === "fr" ? "à" : "in"} ${location}` : listing.name;
    return detailMetadata(locale, `/shida/hotels/${listing.slug}`, title, listing.description, image);
  } catch { return { title: marketplaceCopy[locale].notFound, robots: { index: false, follow: false } }; }
}

export async function apartmentOwnerMetadata(locale: Locale, owner: string): Promise<Metadata> {
  try {
    const profile = await getApartmentOwner(owner);
    const path = `/shida/appartements/proprietaires/${encodeURIComponent(profile.slug || profile.public_ref)}`;
    const count = profile.active_apartment_count;
    const title = locale === "fr"
      ? `${profile.public_name} | Logements disponibles sur SHIDA`
      : `${profile.public_name} | Available homes on SHIDA`;
    const location = publicLocation(profile.area, profile.city);
    const description = locale === "fr"
      ? `Découvrez ${count} logement${count === 1 ? "" : "s"} disponible${count === 1 ? "" : "s"} publié${count === 1 ? "" : "s"} par ${profile.public_name}${location ? ` à ${location}` : ""} sur SHIDA.`
      : `Discover ${count} available home${count === 1 ? "" : "s"} published by ${profile.public_name}${location ? ` in ${location}` : ""} on SHIDA.`;
    const image = profile.apartments.flatMap((listing) => listing.images).map((item) => safePublicImageUrl(item.url)).find(Boolean) ?? null;
    return detailMetadata(locale, path, title, profile.description ?? description, image);
  } catch { return { title: marketplaceCopy[locale].ownerNotFound, robots: { index: false, follow: false } }; }
}
