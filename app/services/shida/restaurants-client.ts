import {restaurantQuery} from "../../lib/marketplace-query";
export {restaurantQuery} from "../../lib/marketplace-query";
import { restaurantPhotoUrl } from '../../lib/restaurant-photo-public';
import { request, ShidaApiError } from "./public-client";
import { safePublicActionUrl, safePublicImageUrl } from "../../lib/safe-public-url";

export type RestaurantLocale = "en" | "fr" | "ln" | "sw";
export type RestaurantSearch = Record<string, string | string[] | undefined>;
const root = "/api/public/shida";
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new ShidaApiError("malformed");
  return value as Record<string, unknown>;
}
function text(value: unknown): string | null { return typeof value === "string" && value.trim() ? value.trim() : null; }
function required(value: unknown): string { const result = text(value); if (!result) throw new ShidaApiError("malformed"); return result; }
function array(value: unknown): unknown[] { if (!Array.isArray(value)) throw new ShidaApiError("malformed"); return value; }
function integer(value: unknown): number { if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) throw new ShidaApiError("malformed"); return value; }
function choice<T extends string>(value: unknown, choices: readonly T[]): T {
  if (!choices.includes(value as T)) throw new ShidaApiError("malformed"); return value as T;
}
function reference(value: unknown): string { const result = required(value); if (!/^[A-Za-z0-9_-]+$/.test(result)) throw new ShidaApiError("malformed"); return result; }
function amount(value: unknown): string | null { if (value == null) return null; const result = required(value); if (!/^\d+(?:\.\d+)?$/.test(result)) throw new ShidaApiError("malformed"); return result; }
function identity(value: unknown) { const data = object(value); return { public_ref: reference(data.public_ref), name: text(data.name) }; }
function hours(value: unknown) {
  const data = object(value);
  const schedule = data.schedule == null ? null : object(data.schedule);
  return {
    timezone_name: text(data.timezone_name),
    status: choice(data.status, ["open", "closed", "unknown"]),
    basis: choice(data.basis, ["exceptional_closure", "weekly_schedule", "unknown"]),
    windows: schedule ? array(schedule.windows).map((value) => {
      const row = object(value), weekday = integer(row.weekday);
      const start = required(row.start), end = required(row.end);
      if (weekday > 6 || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(start) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(end)) throw new ShidaApiError("malformed");
      return { weekday, start, end };
    }) : [],
    closures: array(data.exceptional_closures ?? []).map((value) => { const row = object(value); return { starts_at: required(row.starts_at), ends_at: required(row.ends_at) }; }),
    evaluated_at: text(data.evaluated_at),
  };
}
export function parseRestaurant(value: unknown) {
  const data = object(value), location = object(data.location);
  const summary = data.menu_summary == null ? null : object(data.menu_summary);
  const reviewSummary = data.review_summary == null ? null : object(data.review_summary);
  const photo = data.establishment_photo == null ? null : object(data.establishment_photo);
  const logo = data.logo == null ? null : object(data.logo);
  return {
    ...identity(data), description: text(data.description), type_label: text(data.type_label),
    // Deliberately exclude all non-public fields, raw addresses, contact details and restriction reasons.
    location: [text(location.city), text(location.commune), text(location.quartier), ...(location.address_visibility === "public" ? [text(location.address), text(location.landmark)] : [])].filter((part): part is string => !!part).filter((part, index, all) => all.indexOf(part) === index).join(", "),
    general_location: [text(location.commune), text(location.city)].filter(Boolean).join(", "),
    hours: hours(data.hours), opening_information: text(data.opening_information),
    service_modes: array(data.service_modes ?? []).map(required),
    images: array(data.images ?? []).map((value) => { const row = object(value); return { url: safePublicImageUrl(text(row.url)), alt: text(row.alt) }; }).filter((image) => image.url),
    establishment_photo: photo ? { url: restaurantPhotoUrl(text(photo.url)), alt: text(photo.alt) } : null,
    logo: logo ? { url: safePublicImageUrl(text(logo.url)), alt: text(logo.alt) } : null,
    menu_summary: summary ? { available: integer(summary.available_count), sold_out: integer(summary.sold_out_count), temporarily_unavailable: integer(summary.temporarily_unavailable_count) } : null,
    review_summary: reviewSummary && reviewSummary.available === true ? {
      average: reviewSummary.average == null ? null : Number(reviewSummary.average),
      count: integer(reviewSummary.count),
    } : null,
    ordering_available: data.ordering_available === true,
    owning_business: data.owning_business == null ? null : identity(data.owning_business),
  };
}
export type Restaurant = ReturnType<typeof parseRestaurant>;
export function parseMenuItem(value: unknown) {
  const data = object(value), category = object(data.category);
  if (data.visible !== true || category.visible !== true) throw new ShidaApiError("malformed");
  const dated = data.dated_offering == null ? null : object(data.dated_offering);
  if (dated && dated.state !== "current") throw new ShidaApiError("malformed");
  return {
    ...identity(data), establishment_ref: reference(data.establishment_ref),
    category: identity(category), description: text(data.description), image_url: restaurantPhotoUrl(text(data.image_url)),
    presentation: choice(data.presentation, ["fixed_dish", "component"]),
    pricing_model: choice(data.pricing_model, ["UNKNOWN", "UNIT_PRICED", "AMOUNT_PRICED"]),
    currency: data.currency == null ? null : choice(data.currency, ["CDF", "USD"]),
    amount_mode: data.amount_mode == null ? "configured" : choice(data.amount_mode,["configured","flexible"]), amount_step: amount(data.amount_step),
    unit_price: amount(data.unit_price), allowed_amounts: data.allowed_amounts == null ? [] : array(data.allowed_amounts).map((value) => { const result = amount(value); if (result === null) throw new ShidaApiError("malformed"); return result; }), minimum_amount: amount(data.minimum_amount),
    sale_unit_label: text(data.sale_unit_label), availability: choice(data.availability, ["available", "sold_out", "temporarily_unavailable"]),
    dated_offering: dated ? { starts_at: required(dated.starts_at), ends_at: required(dated.ends_at), timezone_name: required(dated.timezone_name) } : null,
  };
}
export type RestaurantMenuItem = ReturnType<typeof parseMenuItem>;
function envelope<T>(value: unknown, parser: (value: unknown) => T) {
  const data = object(value), page = integer(data.page), page_size = integer(data.page_size);
  if (page < 1 || page_size < 1 || page_size > 50) throw new ShidaApiError("malformed");
  return { items: array(data.items).map(parser), total: integer(data.total), page, page_size };
}

function query(locale: RestaurantLocale, params = new URLSearchParams()) { const result = new URLSearchParams(params); result.set("language", locale); return `?${result}`; }
export async function getRestaurants(locale: RestaurantLocale, raw: RestaurantSearch, pageSize?: number) {
  const params = restaurantQuery(raw);
  if (pageSize !== undefined) params.set('page_size', String(Math.max(1, Math.min(50, pageSize))));
  const data = object(await request(`${root}/restaurants${query(locale, params)}`, false));
  return { ...envelope(data, parseRestaurant), service_mode_options: array(data.service_mode_options ?? []).map(required) };
}
export async function getRestaurant(locale: RestaurantLocale, id: string) { return parseRestaurant(await request(`${root}/restaurants/${encodeURIComponent(id)}${query(locale)}`, false)); }
export async function getRestaurantReviews(id: string, page = "1") {
  const data = object(await request(`${root}/restaurants/${encodeURIComponent(id)}/reviews?page=${encodeURIComponent(page)}&page_size=5`, false));
  return envelope(data, (value) => {
    const row = object(value);
    const rating = integer(row.rating);
    if (rating < 1 || rating > 5) throw new ShidaApiError("malformed");
    return {review_ref: reference(row.review_ref), rating, comment: text(row.comment),
      verified_experience: row.verified_experience === true,
      seller_response: text(row.seller_response), reviewer: text(row.reviewer),
      created_at: required(row.created_at)};
  });
}
export async function getRestaurantMenu(locale: RestaurantLocale, id: string, page = "1", pageSize?: number) {
  const params = restaurantQuery({page});
  if (pageSize !== undefined) params.set('page_size', String(Math.max(1, Math.min(50, pageSize))));
  const data = object(await request(`${root}/restaurants/${encodeURIComponent(id)}/menu${query(locale, params)}`, false));
  if (data.establishment_ref !== id) throw new ShidaApiError("malformed");
  const result = envelope(data, parseMenuItem);
  if (result.items.some((item) => item.establishment_ref !== id)) throw new ShidaApiError("malformed");
  return { ...result, hours: hours(data.hours) };
}
export async function getRestaurantMenuItem(locale: RestaurantLocale, id: string, itemRef: string) {
  const item = parseMenuItem(await request(`${root}/restaurants/${encodeURIComponent(id)}/menu/${encodeURIComponent(itemRef)}${query(locale)}`, false));
  if (item.establishment_ref !== id || item.public_ref !== itemRef) throw new ShidaApiError('malformed');
  return item;
}

/** Existing SQL-paginated dish search returns up to three privacy-checked snippets per parent. */
export async function getRestaurantDishMatches(locale: RestaurantLocale, raw: RestaurantSearch) {
  const params = restaurantQuery(raw); params.set('page_size','4');
  const data = object(await request(`${root}/restaurants${query(locale,params)}`,false));
  return envelope(data,value=>{
    const row=object(value), establishment=parseRestaurant(row), matches=object(row.dish_matches);
    const items=array(matches.items).map(parseMenuItem);
    if(items.length>3 || items.some(item=>item.establishment_ref!==establishment.public_ref)) throw new ShidaApiError('malformed');
    return {establishment,items};
  });
}
/** One independently paginated request; never fetch full menus for discovery. */
export async function getRestaurantDishes(locale: RestaurantLocale, raw: RestaurantSearch) {
  const params = restaurantQuery({...raw, page: raw.dish_page ?? '1'});
  params.set('page_size', '6');
  const data = object(await request(`${root}/restaurant-dishes${query(locale, params)}`, false));
  return envelope(data, value => {
    const row = object(value), parent = object(row.establishment), item = parseMenuItem(row.item);
    const establishment = {public_ref: reference(parent.public_ref), name: required(parent.name), general_location: text(parent.general_location)};
    if (item.establishment_ref !== establishment.public_ref) throw new ShidaApiError('malformed');
    return {establishment, item};
  });
}
export async function getRestaurantWebOptions(id: string) {
  const data = object(await request(`${root}/restaurants/${encodeURIComponent(id)}/ordering-options`, false));
  const methods = object(data.methods);
  const parseWindow = (value: unknown) => { const row = object(value); return { public_ref: reference(row.public_ref), starts_at: required(row.starts_at), ends_at: required(row.ends_at), timezone_name: text(row.timezone_name) }; };
  const pickup = methods.pickup == null ? null : object(methods.pickup);
  const delivery = methods.delivery == null ? null : object(methods.delivery);
  const areas = delivery ? array(delivery.areas).map(value => { const row = object(value); return { country: required(row.country), city: required(row.city), commune: required(row.commune), quartier: text(row.quartier), scope: choice(row.scope, ["whole_commune", "quartier"]) }; }) : [];
  const fee = delivery ? object(delivery.fee) : null;
  return { available: data.available === true,
    pickup: pickup ? { windows: array(pickup.windows).map(parseWindow) } : null,
    delivery: delivery && fee ? { windows: array(delivery.windows).map(parseWindow), areas, fee: { amount: required(fee.amount), currency: choice(fee.currency, ["CDF", "USD"]) } } : null };
}
export type RestaurantWebOptions = Awaited<ReturnType<typeof getRestaurantWebOptions>>;
export async function getRestaurantActions(locale: RestaurantLocale, id: string) {
  const data = object(await request(`${root}/entity-actions/restaurant/${encodeURIComponent(id)}${query(locale)}`, false));
  if (data.public_ref !== id || data.target_type !== "restaurant") throw new ShidaApiError("malformed");
  return {
    save: data.can_save_in_shida === true ? safePublicActionUrl(text(data.save_url)) : null,
    follow: data.can_follow_in_shida === true ? safePublicActionUrl(text(data.follow_url)) : null,
    share: data.link_destination_available === true ? safePublicActionUrl(text(data.share_url)) : null,
    menu: safePublicActionUrl(text(data.menu_share_url)),
  };
}
export function parseBusiness(value: unknown) {
  const data = object(value);
  const image=data.profile_image==null?null:object(data.profile_image);
  const imageUrl=image?safePublicImageUrl(text(image.url)):null;
  const publicEmail=text(data.public_email);
  const publicPhone=text(data.public_phone);
  const link=(value:unknown,host?:string)=>{
    const raw=text(value);
    if(!raw)return null;
    try{
      const url=new URL(raw);
      if(url.protocol!=="https:"||url.username||url.password||url.port||url.search||url.hash)return null;
      if(host&&url.hostname!==host&&!url.hostname.endsWith("."+host))return null;
      return raw;
    }catch{return null;}
  };
  return { ...identity(data),city:text(data.city),area:text(data.area),description:text(data.description),
    profile_image:imageUrl?{url:imageUrl,alt:text(image?.alt)??text(data.name)??''}:null,
    public_email:publicEmail&&/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(publicEmail)?publicEmail:null,
    public_phone:publicPhone&&/^\+?[0-9 .()\-]{6,32}$/.test(publicPhone)&&/[0-9]{6}/.test(publicPhone.replace(/\D/g,""))?publicPhone:null,
    website_url:link(data.website_url),linkedin_url:link(data.linkedin_url,"linkedin.com"),
    facebook_url:link(data.facebook_url,"facebook.com"),instagram_url:link(data.instagram_url,"instagram.com"),
    other_url:link(data.other_url),
    employer_ref:typeof data.employer_ref==='string'&&/^EMP_[A-Za-z0-9_-]+$/.test(data.employer_ref)?data.employer_ref:null,
    verification_status:data.verification_status==='verified'?'verified' as const:'unverified' as const,
    vacancies_only:data.vacancies_only===true, activities: envelope(data.activities, (value) => {
    const activity = object(value);
    return { ...identity(activity), marketplace: choice(activity.marketplace, ["restaurants", "services", "wenze", "jobs"]) };
  }) };
}
export async function getRestaurantBusiness(locale: RestaurantLocale, id: string, page = "1", vacanciesOnly=false) {
  const result = parseBusiness(await request(`${root}/businesses/${encodeURIComponent(id)}${query(locale, restaurantQuery({ page }))}${vacanciesOnly?"&vacancies_only=true":""}`, false));
  if (result.public_ref !== id || vacanciesOnly&&!result.vacancies_only) throw new ShidaApiError("malformed");
  return result;
}
