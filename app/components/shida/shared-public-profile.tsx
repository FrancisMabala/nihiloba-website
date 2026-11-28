"use client";
import {useEffect, useRef, useState} from "react";
import {PERSONAL_SESSION_EVENT} from "../../lib/personal-session-browser";
import {LOGIN_EVENT} from "../../lib/personal-login-browser";
import {PUBLIC_PROFILE_IMAGE_LIMIT} from "../../lib/public-profile-browser";
import {publicProfileCopy, type PublicProfileLocale} from "../../lib/public-profile-copy";
import {profileAvatar, sharedPublicProfile, type ProfileSource} from "../../lib/shared-public-profile";
import {SpaceIcon} from "./account-space-icon";
import "./shared-public-profile.css";

const sessionEvents = [PERSONAL_SESSION_EVENT, LOGIN_EVENT, "shida-personal-login-unconfirmed"];
export function onPrivateProfileInvalidation(invalidate: () => void) {
  const storage = (event: StorageEvent) => { if (!event.key || sessionEvents.includes(event.key)) invalidate(); };
  window.addEventListener(PERSONAL_SESSION_EVENT, invalidate);
  window.addEventListener(LOGIN_EVENT, invalidate);
  window.addEventListener("storage", storage);
  return () => {
    window.removeEventListener(PERSONAL_SESSION_EVENT, invalidate);
    window.removeEventListener(LOGIN_EVENT, invalidate);
    window.removeEventListener("storage", storage);
  };
}

function PrivatePhoto({binding, url}: {binding: string; url: string}) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const element = image.current;
    if (!element) return;
    const controller = new AbortController();
    let objectUrl: string | undefined;
    const invalidate = () => {
      controller.abort();
      element.removeAttribute("src");
      element.hidden = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = undefined;
    };
    const removeListeners = onPrivateProfileInvalidation(invalidate);
    void fetch(url, {
      headers: {"X-Shida-Session": binding}, cache: "no-store", credentials: "same-origin", redirect: "error",
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
    }).then(response => {
      if (!response.ok || response.headers.get("content-type")?.split(";")[0] !== "image/jpeg" ||
          Number(response.headers.get("content-length")) > PUBLIC_PROFILE_IMAGE_LIMIT) throw new Error();
      return response.blob();
    }).then(blob => {
      if (controller.signal.aborted || !blob.size || blob.size > PUBLIC_PROFILE_IMAGE_LIMIT) return;
      objectUrl = URL.createObjectURL(blob);
      element.src = objectUrl;
      element.hidden = false;
    }).catch(() => {});
    return () => { removeListeners(); invalidate(); };
  }, [url, binding]);
  // Session-bound image bytes live only in an object URL scoped to this component.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={image} width={48} height={48} alt="" hidden/>;
}

export function SharedProfileIdentity({value, locale, fallback, binding, source, expanded = false, showName = true}: {
  value: unknown; locale: PublicProfileLocale; fallback: string; binding?: string; source?: ProfileSource; expanded?: boolean; showName?: boolean;
}) {
  const [invalidated, setInvalidated] = useState<string>();
  useEffect(() => binding ? onPrivateProfileInvalidation(() => setInvalidated(binding)) : undefined, [binding]);
  const profile = (binding ? invalidated !== binding : !source) && sharedPublicProfile(value);
  const avatar = profile && profileAvatar(profile.avatar?.url, profile.profile_ref, binding ? "private" : "public", source);
  const t = publicProfileCopy[locale];
  return <span className={expanded ? "shared-profile-identity shared-profile-expanded" : "shared-profile-identity"}>
    <span className="shared-profile-photo" aria-hidden="true">
      <SpaceIcon name="people"/>
      {avatar && (binding ? <PrivatePhoto key={binding + avatar.url} binding={binding} url={avatar.url}/>
        // eslint-disable-next-line @next/next/no-img-element
        : <img src={avatar.url} width={48} height={48} alt="" loading="lazy"/>)}
    </span>
    <span className="shared-profile-text">
      {showName&&<strong>{profile ? profile.display_name : fallback}</strong>}
      {expanded && profile && <>
        {profile.public_city && <span>{profile.public_city}</span>}
        {profile.introduction && <span>{profile.introduction}</span>}
        {profile.verification.phone_verified && <span>{t.phone}</span>}
        {profile.member_since && <span>{t.member} {new Intl.DateTimeFormat(locale, {month: "long", year: "numeric", timeZone: "UTC"})
          .format(new Date(profile.member_since + "-01T00:00:00Z"))}</span>}
      </>}
    </span>
  </span>;
}
