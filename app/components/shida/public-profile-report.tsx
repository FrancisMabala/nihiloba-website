"use client";
import {useEffect, useRef, useState, type FormEvent} from "react";
import {profileAvatar, sharedPublicProfile, type ProfileSource, type SharedPublicProfile} from "../../lib/shared-public-profile";
import {sharedProfileCopy} from "../../lib/shared-public-profile-copy";
import type {PublicProfileLocale} from "../../lib/public-profile-copy";
import {useWenzeBuyer} from "./wenze-buyer";
import {onPrivateProfileInvalidation} from "./shared-public-profile";

type Props = {value: unknown; source: ProfileSource; locale: PublicProfileLocale; binding?: string | null; login?: () => void};
const reasons = ["abusive_name", "impersonation", "inappropriate_image"] as const;
type Reason = typeof reasons[number];

export function PublicWenzeProfileReport(props: Omit<Props, "binding" | "login">) {
  const {binding, login} = useWenzeBuyer();
  return <PublicProfileReport {...props} binding={binding} login={login}/>;
}

export function PublicProfileReport(props: Props) {
  const profile = sharedPublicProfile(props.value);
  if (!profile || (!props.binding && !props.login)) return null;
  const audience = props.source.kind === "wenze_seller" || props.source.kind === "wenze_product" ? "public" : "private";
  const avatar = profileAvatar(profile.avatar?.url, profile.profile_ref, audience, props.source);
  return <ReportForm key={JSON.stringify([profile.profile_ref, profile.display_name, avatar?.qualifier,
    props.source.kind, props.source.reference, props.binding])} {...props} profile={profile} qualifier={avatar?.qualifier}/>;
}

function ReportForm({profile, source, locale, binding, login, qualifier}: Props & {profile: SharedPublicProfile; qualifier?: string}) {
  const t = sharedProfileCopy[locale];
  const [reason, setReason] = useState<Reason>("abusive_name");
  const [status, setStatus] = useState<"idle" | "sending" | "failed" | "saved" | "invalidated">("idle");
  const flight = useRef<AbortController | null>(null);
  useEffect(() => {
    if (!binding) return;
    const stop = onPrivateProfileInvalidation(() => {
      flight.current?.abort();
      setStatus("invalidated");
    });
    return () => { stop(); flight.current?.abort(); };
  }, [binding]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!binding || flight.current || status === "invalidated" || (reason === "inappropriate_image" && !qualifier)) return;
    const message = String(new FormData(event.currentTarget).get("message") ?? "").trim();
    if (!message || message.length > 2000) { setStatus("failed"); return; }
    const controller = new AbortController();
    flight.current = controller;
    setStatus("sending");
    try {
      const result = await fetch("/api/shida/personal/support/profile-report/", {
        method: "POST", cache: "no-store", credentials: "same-origin", redirect: "error",
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
        headers: {"X-Shida-Session": binding, "Content-Type": "application/json"},
        body: JSON.stringify({source_kind: source.kind, source_ref: source.reference, profile_ref: profile.profile_ref,
          reason, message, language: locale, ...(reason === "inappropriate_image" ? {avatar_qualifier: qualifier} : {})}),
      });
      const saved = await result.json();
      if (!result.ok || saved?.status !== "persisted" || !/^SCT_[A-Za-z0-9_-]{1,100}$/.test(saved?.reference ?? "")) throw new Error();
      if (!controller.signal.aborted) setStatus("saved");
    } catch {
      if (!controller.signal.aborted) setStatus("failed");
    } finally { flight.current = null; }
  }
  if (status === "invalidated") return null;
  if (!binding) return <button className="button button-secondary" type="button" onClick={login}>{t.report}</button>;
  return <details className="shared-profile-report">
    <summary>{t.report}</summary>
    {status === "saved" ? <p role="status">{t.submitted}</p> : <form onSubmit={submit}>
      <label>{t.reason}<select value={reason} onChange={event => setReason(event.currentTarget.value as Reason)} disabled={status === "sending"}>
        {reasons.filter(key => key !== "inappropriate_image" || qualifier).map(key => <option key={key} value={key}>{t[key]}</option>)}
      </select></label>
      <label>{t.message}<textarea name="message" required maxLength={2000} disabled={status === "sending"}/></label>
      <button className="button button-secondary" type="submit" disabled={status === "sending"}>{t.send}</button>
      {status === "failed" && <p role="alert">{t.failed}</p>}
    </form>}
  </details>;
}
