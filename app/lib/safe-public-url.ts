const CLOUDINARY_HOST = "res.cloudinary.com";
const CLOUDINARY_PREFIX = "/dbrxpvmzp/image/upload/";
const PUBLIC_GO_PATH = /^\/go\/[A-Za-z0-9_-]+\/?$/;
const WHATSAPP_PATH = /^\/[A-Za-z0-9_-]+\/?$/;
const WEBSITE_ORIGIN = "https://nihiloba.com";
const ORGANIZATION_MEDIA_PATH = /^\/api\/public\/shida\/businesses\/BUS_[A-Za-z0-9_-]+\/media\/(?:logo|cover)\/OPM_[a-f0-9]{32}$/;

export function safeOrganizationProfileMediaUrl(value:string|null|undefined):string|null{
  if(!value)return null;
  try{
    const url=new URL(value);
    return url.origin==='https://api.nihiloba.com'&&!url.username&&!url.password&&!url.search&&!url.hash&&
      ORGANIZATION_MEDIA_PATH.test(url.pathname)?value:null;
  }catch{return null;}
}

export function safeWenzeBusinessContact(value: string | null | undefined): string | null {
  return value && /^https:\/\/wa\.me\/[1-9][0-9]{7,14}(?:\?text=[A-Za-z0-9_-]{1,80})?$/.test(value) ? value : null;
}

export function safePublicActionUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port || url.hash) return null;

    const allowed = url.hostname === "wa.me"
      ? WHATSAPP_PATH.test(url.pathname) && [...url.searchParams.keys()].every((key) => key === "text")
      : (url.hostname === "api.nihiloba.com" || url.hostname === "nihiloba.com") &&
        PUBLIC_GO_PATH.test(url.pathname) && !url.search;
    return allowed ? value : null;
  } catch {
    return null;
  }
}

export function safePublicImageUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const employerPhoto=safePersonalEmployerPhotoUrl(value);if(employerPhoto)return employerPhoto;
  const organizationMedia=safeOrganizationProfileMediaUrl(value);if(organizationMedia)return organizationMedia;
  try {
    const url = new URL(value);
    if(url.origin === 'https://api.nihiloba.com' && !url.username && !url.password && !url.search && !url.hash && /^\/api\/apartments\/photos\/APF_[a-f0-9]{32}$/.test(url.pathname)) return value;
    return url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      !url.hash &&
      url.hostname === CLOUDINARY_HOST &&
      url.pathname.startsWith(CLOUDINARY_PREFIX)
      ? value
      : null;
  } catch {
    return null;
  }
}

// Only newly consented portraits use this revocable public route. Never treat a
// historical provider URL or the generic authenticated asset route as consent.
export function safePersonalEmployerPhotoUrl(value:string|null|undefined):string|null{
  const match=value?.match(/^\/(?:api\/public\/emploi\/employer-photos|api\/shida\/employer-photo)\/(AST_[A-Za-z0-9_-]{1,76})\/?$/);
  return match?'/api/shida/employer-photo/'+match[1]+'/':null;
}

export function safePublicExternalUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? value : null;
  } catch {
    return null;
  }
}

export function safePublicWebsiteUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value, WEBSITE_ORIGIN);
    const isMarketplacePath = url.pathname.startsWith("/shida/") || url.pathname.startsWith("/fr/shida/");
    if (url.origin !== WEBSITE_ORIGIN || url.username || url.password || url.port || url.search || url.hash || !isMarketplacePath) return null;
    return value;
  } catch {
    return null;
  }
}
