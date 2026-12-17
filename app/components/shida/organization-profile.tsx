import type { ReactNode } from "react";
import { businessPublicCopy } from "../../lib/business-public-copy";
import type { OrganizationProfileFields } from "../../lib/organization-profile-fields";
import type { ServiceLocale as Locale } from "../../lib/services-i18n";
import { SpaceIcon, type SpaceIconName } from "./account-space-icon";
import { MarketplaceImage } from "./marketplace-image";
import { OfferText } from "./offer-text";
import { publicLocation } from "./marketplace";
import "./business-public-profile.css";

type Props = {
  locale: Locale;
  profile: OrganizationProfileFields & { name: string };
  actions?: ReactNode;
  provenance?: ReactNode;
  vacancies?: ReactNode;
  vacancyCount?: number;
  activities?: ReactNode;
};

export function OrganizationProfile({ locale, profile, actions, provenance, vacancies, vacancyCount, activities }: Props) {
  const t = businessPublicCopy[locale];
  const location = publicLocation(profile.area, profile.city);
  const initials = profile.name.split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join("").toLocaleUpperCase(locale);
  const contacts: Array<{ label: string; icon: SpaceIconName; value: string; href: string; external?: boolean }> = [];
  if (profile.public_email) contacts.push({ label: t.email, icon: "email", value: profile.public_email, href: `mailto:${profile.public_email}` });
  if (profile.public_phone) contacts.push({ label: t.phone, icon: "phone", value: profile.public_phone, href: `tel:${profile.public_phone.replace(/[^+0-9]/g, "")}` });
  for (const [label, href] of [[t.website, profile.website_url], ["LinkedIn", profile.linkedin_url], ["Facebook", profile.facebook_url], ["Instagram", profile.instagram_url], [t.other, profile.other_url]]) {
    if (href && label) contacts.push({ label, icon: "info", value: href.replace(/^https:\/\//, "").replace(/\/$/, ""), href, external: true });
  }
  const sections = [
    { id: "about", title: t.about, content: profile.description && <OfferText value={profile.description}/> },
    { id: "vacancies", title: vacancyCount === undefined ? t.jobs : t.jobs + " (" + new Intl.NumberFormat(locale).format(vacancyCount) + ")", content: vacancies },
    { id: "contact", title: t.contact, content: contacts.length > 0 && <dl className="business-public-contact">
      {contacts.map(({ label, icon, value, href, external }) => <div key={label}>
        <SpaceIcon name={icon}/>
        <dt>{label}</dt>
        <dd><a href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>{value}</a></dd>
      </div>)}
    </dl> },
    { id: "activities", title: t.activities, content: activities },
  ].filter(section => Boolean(section.content));

  return <article className="business-public-profile" lang={locale}>
    <header>
      {profile.cover_image && <div className="business-public-cover">
        <MarketplaceImage src={profile.cover_image.url} alt={profile.cover_image.alt ?? ""} fallback="" sizes="(max-width: 720px) 100vw, 960px"/>
      </div>}
      <div className="business-public-identity">
        <div className="business-public-identity-main">
          <div className="business-public-logo" aria-hidden="true">
            <MarketplaceImage src={profile.profile_image?.url ?? null} alt="" fallback={initials} sizes="88px"/>
          </div>
          <div className="business-public-title">
            <div className="org-heading">
              <h1>{profile.name}</h1>
              {profile.verification_status === "verified" && <p className="business-public-verified"><SpaceIcon name="shield"/>{t.verified}</p>}
            </div>
            <div className="business-public-signals">
              {profile.industry && <p><SpaceIcon name="business"/>{profile.industry}</p>}
              {location && <p><SpaceIcon name="pin"/>{location}</p>}
              {profile.follower_count !== null && <p><SpaceIcon name="people"/>{new Intl.NumberFormat(locale).format(profile.follower_count)} {profile.follower_count === 1 ? t.follower : t.followers}</p>}
            </div>
          </div>
        </div>
        {actions && <div className="business-public-actions">{actions}</div>}
      </div>
    </header>
    {provenance}
    {sections.length > 1 && <nav className="business-public-sections" aria-label={t.sections}>
      {sections.map(({ id, title }) => <a key={id} href={`#${id}`}>{title}</a>)}
    </nav>}
    {sections.map(({ id, title, content }) => <section key={id} id={id} className="business-public-section" aria-labelledby={`organization-${id}`}>
      <h2 id={`organization-${id}`}>{title}</h2>
      {content}
    </section>)}
  </article>;
}
