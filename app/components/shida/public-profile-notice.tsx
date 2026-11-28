import {useState, type MouseEvent} from "react";
import {useRouter} from "next/navigation";
import {publicProfileCopy, type PublicProfileLocale} from "../../lib/public-profile-copy";
import {publicProfileNoticeCopy} from "../../lib/public-profile-notice-copy";
import {publicProfileRequirements, type ProfileRequirement, type PublicProfileOwner} from "../../lib/public-profile-browser";
import {readArticleListLocation} from "../../lib/individual-article-manager";
import {prepareWenzeProfileVerification, wenzeProfileAccountPath} from "../../lib/wenze-public-profile-intent";
import "./public-profile-notice.css";

export function profileNoticeRequirements(owner: Pick<PublicProfileOwner, "missing_requirements">) {
  return publicProfileRequirements.filter(key => owner.missing_requirements.includes(key));
}

export function PublicProfileNoticeContent({
  locale, requirements, accountPath, onOpen, onDismiss,
}: {
  locale: PublicProfileLocale;
  requirements: ProfileRequirement[];
  accountPath: string;
  onOpen?: (event: MouseEvent<HTMLAnchorElement>) => void;
  onDismiss: () => void;
}) {
  if (!requirements.length) return null;
  const t = publicProfileNoticeCopy[locale];
  const profile = publicProfileCopy[locale];
  return <aside className="profile-completion-notice" aria-label={t.title}>
    <div>
      <strong>{t.title}</strong>
      <p>{profile.missing} · {requirements.map(key => profile[key]).join(" · ")}</p>
    </div>
    <div className="profile-completion-actions">
      <a href={accountPath} onClick={onOpen}>{t.action}</a>
      <button type="button" onClick={onDismiss}>{t.dismiss}</button>
    </div>
  </aside>;
}

export function PublicProfileNotice({owner, locale, articleRef, onDismiss}: {
  owner: PublicProfileOwner;
  locale: PublicProfileLocale;
  articleRef?: string;
  onDismiss: () => void;
}) {
  const router = useRouter();
  const surface = articleRef ? "article" : "inventory";
  const accountPath = (locale === "en" ? "" : "/" + locale) + "/shida/space/?view=settings#public-profile";
  const dismissKey = "shida-public-profile-notice:" + surface + ":" + owner.account_ref;
  const [dismissed, setDismissed] = useState(() => {
    try { return sessionStorage.getItem(dismissKey) === "dismissed"; }
    catch { return false; }
  });

  if (dismissed) return null;
  return <PublicProfileNoticeContent locale={locale} requirements={profileNoticeRequirements(owner)} accountPath={accountPath}
    onDismiss={() => {
      setDismissed(true);
      try { sessionStorage.setItem(dismissKey, "dismissed"); } catch { /* Retain in-memory dismissal. */ }
      onDismiss();
    }}
    onOpen={event => {
      if (!articleRef || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const list = readArticleListLocation(new URLSearchParams(location.search));
      if (!prepareWenzeProfileVerification(owner.account_ref, {kind: "product", reference: articleRef}, list)) return;
      event.preventDefault();
      router.push(wenzeProfileAccountPath(locale));
    }}/>;
}
