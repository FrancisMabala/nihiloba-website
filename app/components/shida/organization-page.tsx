import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { businessPublicCopy } from "../../lib/business-public-copy";
import { employerCopy, employerCandidateCopy } from "../../lib/employer-page-copy";
import { organizationHref, organizationPath, type OrganizationSearch } from "../../lib/organization-profile-path";
import { jobSearchPath } from "../../lib/job-search-copy";
import { restaurantCopy, restaurantPath, restaurantReturn } from "../../lib/restaurant-i18n";
import type { ServiceLocale as Locale } from "../../lib/services-i18n";
import { getJobEmployer, ShidaApiError } from "../../services/shida/public-client";
import { getOrganizationBusiness, restaurantQuery } from "../../services/shida/restaurants-client";
import { EmployerPageView } from "./employer-page-view";
import { JobAccess } from "./job-access";
import { JobSafetyReport } from "./job-public-actions";
import { JobCard } from "./job-presentation";
import { JobRelationshipActions } from "./job-relationship-actions";
import { marketplacePath, MarketplaceState } from "./marketplace";
import { MarketplaceBreadcrumb } from "./marketplace-primitives";
import { OrganizationProfile } from "./organization-profile";
import { ProfessionalShare } from "./professional-share";
import { RestaurantRevalidation } from "./restaurant-revalidation";
import { RestaurantRetry } from "./restaurant-retry";
import "./jobs-public.css";

const businessReference = /^BUS[-_][A-Za-z0-9_-]+$/;
const validReference = /^[A-Za-z0-9][A-Za-z0-9_-]{0,159}$/;
const locales = ["en", "fr", "ln", "sw"] as const;

async function organizationDetails(locale: Locale, reference: string, search: OrganizationSearch) {
  if (!validReference.test(reference)) notFound();
  if (businessReference.test(reference)) {
    const page = restaurantQuery(search).get("page") ?? "1";
    const business = await getOrganizationBusiness(locale, reference, page, search.view === "jobs");
    // Activity links remain available during an isolated employment API failure.
    const employer = business.employer_ref
      ? await getJobEmployer(business.employer_ref, locale).catch((error: unknown) => {
        if (error instanceof ShidaApiError) return null;
        throw error;
      })
      : null;
    return { business, employer };
  }
  return { business: null, employer: await getJobEmployer(reference, locale) };
}

function OrganizationActivities({ business, locale, search, marketplace, exclude }: {
  exclude?: ReadonlySet<string>;
  business: NonNullable<Awaited<ReturnType<typeof organizationDetails>>["business"]>;
  locale: Locale;
  search: OrganizationSearch;
  marketplace: "activities" | "jobs";
}) {
  const t = restaurantCopy[locale], back = restaurantReturn(search);
  const items = business.activities.items.filter(item => !exclude?.has(item.public_ref) && (item.marketplace === "jobs") === (marketplace === "jobs"));
  if (!items.length) return null;

  return <ul className="organization-activities">{items.map(item => {
      const marketplace = item.marketplace === "jobs" ? "emplois" : item.marketplace;
      const path = marketplacePath(locale, `/shida/${marketplace}/${encodeURIComponent(item.public_ref)}`);
      const href = marketplace === "restaurants" && back ? `${path}?${new URLSearchParams({ back })}` : path;
      return <li key={item.public_ref}><a href={href}>{item.name || item.public_ref}</a><span>{item.marketplace === "restaurants" ? t.title : t[item.marketplace]}</span></li>;
    })}</ul>;
}

export async function OrganizationPage({ locale, reference, search = {} }: { locale: Locale; reference: string; search?: OrganizationSearch }) {
  const t = businessPublicCopy[locale], c = employerCopy[locale];
  const jobsPath = marketplacePath(locale, "/shida/emplois");
  let details: Awaited<ReturnType<typeof organizationDetails>>;
  try {
    details = await organizationDetails(locale, reference, search);
  } catch (error) {
    if (!(error instanceof ShidaApiError)) throw error;
    if (error.kind === "not-found") notFound();
    return <div className="organization-page container" lang={locale}>
      <MarketplaceState>{t.unavailable}</MarketplaceState><RestaurantRetry label={t.retry}/>
    </div>;
  }
  const { business, employer } = details;
  if (!business && employer?.business_ref && employer.management_status === "managed") {
    redirect(organizationHref(locale, employer.business_ref, search, true));
  }
  const profile = business ?? employer;
  if (!profile || (!business && employer?.identity_type === "individual")) notFound();

  const name = profile.name || t.organization;
  const fromJobs = search.from === "jobs" || search.view === "jobs";
  const establishment = typeof search.establishment === "string" && validReference.test(search.establishment) ? search.establishment : null;
  const followRef = business?.employer_ref ?? employer?.public_ref;
  const reportRef = followRef ?? business?.public_ref;
  const directory = employer?.identity_type === "organization_directory";
  const referenced = directory && employer?.management_status === "shida_created";
  const publishedJobs = employer?.jobs.filter(job => job.status === "open" && !["expired", "closed", "archived", "source_invalid"].includes(job.lifecycle_state)) ?? [];
  const path = organizationPath(locale, profile.public_ref);
  const businessEntry = followRef ? `https://business.nihiloba.com/employer-management/${encodeURIComponent(followRef)}?lang=${locale}` : null;
  const claimPath = businessEntry && followRef && process.env.NEXT_PUBLIC_SHIDA_WEB_REGISTRATION_ENABLED === "true"
    ? `${marketplacePath(locale, "/shida/register")}?employer=${encodeURIComponent(followRef)}`
    : businessEntry;
  const activities = business?.activities.items ?? [];
  // Legacy public activities can predate the current employer identity.
  const listed = new Set(publishedJobs.map(job => job.public_ref));
  const otherJobs = activities.filter(item => item.marketplace === "jobs" && !listed.has(item.public_ref));
  const complete = business && business.activities.total === activities.length;
  const vacancyCount = otherJobs.length || !employer
    ? complete && (employer || !business.employer_ref) ? listed.size + otherJobs.length : undefined
    : employer.open_job_count || !business || complete ? employer.open_job_count : undefined;

  return <JobAccess locale={locale}><div className="organization-page container" lang={locale}>
    <RestaurantRevalidation/>
    <MarketplaceBreadcrumb label={t.breadcrumb} items={[
      { label: "SHIDA", href: marketplacePath(locale, "/shida") }, { label: t.organizations }, { label: name },
    ]}/>
    {fromJobs ? <Link className="organization-return" href={jobsPath}>← {c.back}</Link>
      : establishment ? <a className="organization-return" href={`${restaurantPath(locale, `/${encodeURIComponent(establishment)}`)}?${new URLSearchParams({ back: restaurantReturn(search) })}`}>← {restaurantCopy[locale].details}</a>
      : null}
    {directory && employer && <EmployerPageView key={employer.public_ref} reference={employer.public_ref}/>}
    <OrganizationProfile locale={locale} profile={{ ...profile, name }} actions={<>
      {followRef && <JobRelationshipActions locale={locale} employerReference={followRef} canFollow canSave={false}/>}
      <ProfessionalShare locale={locale} path={path} name={name} iconOnly/>
    </>}
    provenance={referenced || (!business && employer?.management_status === "managed") || reportRef ? <div className="organization-provenance">
      {referenced && <><p>{c.created}. {c.intro}</p>{claimPath && <a href={claimPath}>{c.create}</a>}</>}
      {!business && employer?.management_status === "managed" && <p>{c.managedProfile}</p>}
      {reportRef && <JobSafetyReport key={reportRef} locale={locale} reference={reportRef} targetType="provider" label={t.reportOrganization} fallback={null}/>}
    </div> : null}
    vacancyCount={vacancyCount}
    vacancies={publishedJobs.length || otherJobs.length ? <>
      {publishedJobs.length > 0 && <div className="job-result-list">{publishedJobs.map(item => <JobCard key={item.public_ref} item={item} locale={locale} forEmployer/>)}</div>}
      {business && otherJobs.length > 0 && <OrganizationActivities business={business} locale={locale} search={search} marketplace="jobs" exclude={listed}/>}
    </> : vacancyCount === 0
          ? <p>{t.emptyJobs}</p> : null}
    activities={business && activities.some(item => item.marketplace !== "jobs")
      ? <OrganizationActivities business={business} locale={locale} search={search} marketplace="activities"/>
      : null}/>
    {business && business.activities.total > business.activities.page_size && <nav className="organization-pagination" aria-label={restaurantCopy[locale].page}>
      {business.activities.page > 1 && <Link href={organizationHref(locale, business.public_ref, { ...search, page: String(business.activities.page - 1) })}>{restaurantCopy[locale].previous}</Link>}
      <span aria-current="page">{restaurantCopy[locale].page} {business.activities.page} / {Math.ceil(business.activities.total / business.activities.page_size)}</span>
      {business.activities.page * business.activities.page_size < business.activities.total && <Link href={organizationHref(locale, business.public_ref, { ...search, page: String(business.activities.page + 1) })}>{restaurantCopy[locale].next}</Link>}
    </nav>}
    {fromJobs && followRef && <nav className="organization-candidate-links" aria-label={employerCandidateCopy[locale].title}>
      <Link href={jobSearchPath(locale, "profiles")}>{employerCandidateCopy[locale].profile}</Link>
      <Link href={jobSearchPath(locale, "alerts")}>{employerCandidateCopy[locale].alerts}</Link>
    </nav>}
  </div></JobAccess>;
}

export async function organizationMetadata(locale: Locale, reference: string): Promise<Metadata> {
  const t = businessPublicCopy[locale];
  try {
    if (!validReference.test(reference)) throw new ShidaApiError("not-found");
    const profile = businessReference.test(reference)
      ? await getOrganizationBusiness(locale, reference)
      : await getJobEmployer(reference, locale);
    const key = "business_ref" in profile && profile.business_ref ? profile.business_ref : profile.public_ref;
    const canonical = organizationPath(locale, key), title = `${profile.name || t.organization} | SHIDA`;
    const image = profile.cover_image?.url ?? profile.profile_image?.url;
    const description = profile.description || [profile.name, t.organization, "SHIDA"].filter(Boolean).join(" · ");
    return {
      title,
      description,
      alternates: { canonical, languages: {...Object.fromEntries(locales.map(lang => [lang, organizationPath(lang, key)])), "x-default":organizationPath("en",key)} },
      openGraph: { title, description, url: canonical, images: image ? [{ url: image }] : undefined },
      robots: { index: !businessReference.test(key), follow: true },
    };
  } catch {
    return { title: t.unavailable, robots: { index: false, follow: false } };
  }
}
