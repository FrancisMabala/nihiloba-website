"use client";
import {EmailLogin} from './email-login';
import {authDesignCopy} from '../../lib/auth-design-copy';
import {PasskeyLogin} from './passkey-login';
import {residenceCopy} from "@/app/lib/registration/residence-copy";
import {VerificationInput,verificationHelp} from './verification-code';
import {SpaceIcon} from './account-space-icon';
import './auth-design.css';
import {mySpaceCopy} from "../../lib/my-space-refinement-copy";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { personalLoginCopy } from "../../lib/personal-login-copy";
import { announceLoginAttempt, authMutation, LOGIN_EVENT, loginRequest, markLoginUnconfirmed } from "../../lib/personal-login-browser";
import { announcePersonalSessionChange, refreshPersonalPasskeyLabel, PERSONAL_SESSION_EVENT } from "../../lib/personal-session-browser";
import { registrationCopy, registrationEligibility, registrationFlowCopy } from "../../lib/registration/copy";
import { refinementCopy } from "../../lib/registration/refinement-copy";
import {registrationReturnPath} from '../../lib/registration/return-path';
import type {ResumedChallenge} from '../../lib/registration/challenge-resume';
import {registrationResumeCopy} from '../../lib/registration/resume-copy';

const subscribeLocation = (changed:()=>void) => {
  window.addEventListener('popstate',changed);
  return ()=>window.removeEventListener('popstate',changed);
};
const locationSnapshot = ()=>window.location.pathname+window.location.search;
const serverLocationSnapshot = ()=>'';

type State = "eligibility_required" | "idle" | "creating" | "pending" | "code" | "exchanging" | "expired" | "onboarding_required" | "cancelled" | "unavailable" | "rate_limited" | "uncertain" | "phone_mismatch";
type Challenge = { challenge_ref: string; whatsapp_url?: string; expires_at: string };

// In-place authentication deliberately leaves the complete local URL, filters and language intact.
export function PersonalWhatsAppLogin({ locale, onAuthenticated, registration = false, heading, expectedPhone, returnTo, initialChallenge, initialUncertain=false, whatsappOnly=false, onCancelled }: { locale: keyof typeof personalLoginCopy; onAuthenticated: () => void; registration?: boolean; heading?: string; expectedPhone?:string; returnTo?:string; initialChallenge?:ResumedChallenge|null; initialUncertain?:boolean; whatsappOnly?:boolean; onCancelled?:()=>void }) {
  const pathname = usePathname();
  const currentLocation=useSyncExternalStore(subscribeLocation,locationSnapshot,serverLocationSnapshot);
  const registrationDestination=registrationReturnPath(returnTo??currentLocation,pathname);
  const design=authDesignCopy[locale];
  const r=refinementCopy[locale];
  const t = { ...personalLoginCopy[locale],phone_mismatch:r.mismatch, ...(registration ? { start:personalLoginCopy[locale].open, help: registrationCopy[locale].verificationHelp, verify: registrationCopy[locale].verifyButton } : {}), ...(heading ? { title: heading } : {}) };
  const [state, setState] = useState<State>(()=>initialUncertain?'uncertain':registration&&initialChallenge ? initialChallenge.status==='verified'?'code':'pending' : 'idle');
  const [challenge, setChallenge] = useState<Challenge | null>(()=>registration&&initialChallenge?initialChallenge:null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState(false);
  const codeId = useId();
  const eligibilityId = useId();
  const [eligible, setEligible] = useState(false);
  const submitting = useRef(false);
  const epoch = useRef(0), alive = useRef(false), read = useRef<AbortController | null>(null);
  const started = useRef(Boolean(registration&&initialChallenge));
  const callback = useRef(onAuthenticated);
  useEffect(() => { callback.current = onAuthenticated; }, [onAuthenticated]);
  useEffect(() => {
    alive.current = true;
    const stop = () => { if (!started.current) return; ++epoch.current; read.current?.abort(); setChallenge(null); setCode(""); setState("cancelled"); };
    const storage = (e: StorageEvent) => { if (e.key === LOGIN_EVENT || e.key === PERSONAL_SESSION_EVENT) stop(); };
    window.addEventListener(LOGIN_EVENT, stop); window.addEventListener(PERSONAL_SESSION_EVENT, stop); window.addEventListener("storage", storage);
    return () => { alive.current = false; read.current?.abort(); window.removeEventListener(LOGIN_EVENT, stop); window.removeEventListener(PERSONAL_SESSION_EVENT, stop); window.removeEventListener("storage", storage); };
  }, []);
  const failure = (error: unknown): State => error instanceof Error && ["expired", "cancelled", "rate_limited", "eligibility_required"].includes(error.message) ? error.message as State : "unavailable";
  async function start() {
    if (registration && !eligible) return;
    announceLoginAttempt(); const current = ++epoch.current;
    started.current = true;
    setChallenge(null); setCode(""); setCodeError(false); setState("creating");
    try {
      const value = await authMutation(async () => {
        if (current !== epoch.current || !alive.current) return null;
        return loginRequest("", "POST", undefined, undefined, registration, locale, eligible);
      });
      if (!alive.current || current !== epoch.current || !value) return;
      setChallenge(value); setState("pending");
      // Keep a visible link when the browser blocks opening a tab after an asynchronous request.
      window.open(value.whatsapp_url, "_blank", "noopener,noreferrer");
    } catch (error) { if (alive.current && current === epoch.current) setState(failure(error)); }
  }
  useEffect(() => {
    if (!challenge || state !== "pending") return;
    const current = epoch.current; let stopped = false, busy = false, checks = 0;
    let timer: ReturnType<typeof setTimeout>;
    const active = () => !stopped && alive.current && current === epoch.current;
    async function poll() {
      if (!active() || busy) return;
      clearTimeout(timer);
      if (Date.now() >= Date.parse(challenge!.expires_at) || checks >= 100) { setChallenge(null); setState("expired"); return; }
      if (!navigator.onLine || document.visibilityState === "hidden") { timer = setTimeout(poll, 3000); return; }
      busy = true; checks++;
      const controller = new AbortController(); read.current = controller;
      const timeout = setTimeout(() => controller.abort(), 12000);
      try {
        const value = await loginRequest(challenge!.challenge_ref, "GET", controller.signal, undefined, registration);
        if (!active()) return;
        if (value.status === "pending") { timer = setTimeout(poll, 3000); return; }
        if (value.status !== "verified") { setChallenge(null); setState(value.reason === "onboarding_required" ? "onboarding_required" : value.status === "expired" ? "expired" : "cancelled"); return; }
        setState("code");
      } catch (error) { if (active()) { setChallenge(null); setState(failure(error)); } }
      finally { clearTimeout(timeout); busy = false; }
    }
    const foreground = () => { if (document.visibilityState === "visible") void poll(); };
    timer = setTimeout(poll, 1000);
    window.addEventListener("focus", foreground); window.addEventListener("online", foreground); document.addEventListener("visibilitychange", foreground);
    return () => { stopped = true; clearTimeout(timer); read.current?.abort(); window.removeEventListener("focus", foreground); window.removeEventListener("online", foreground); document.removeEventListener("visibilitychange", foreground); };
  }, [challenge, state, registration]);
  useEffect(() => {
    if (!challenge || state !== "code") return;
    const timer = setTimeout(() => { setCode(""); setChallenge(null); setState("expired"); }, Math.max(0, Date.parse(challenge.expires_at) - Date.now()));
    return () => clearTimeout(timer);
  }, [challenge, state]);
  async function verify(event: FormEvent) {
    event.preventDefault();
    if ((registration && !eligible) || !challenge || state !== "code" || submitting.current || !/^[0-9]{6}$/.test(code)) return;
    submitting.current = true;
    const current = epoch.current, ref = challenge.challenge_ref, enteredCode = code;
    setCode(""); setCodeError(false); setState("exchanging");
    try {
      const result = await authMutation(async () => {
        if (!alive.current || current !== epoch.current) return "obsolete";
        markLoginUnconfirmed(true);
        try {
          await loginRequest(`${ref}/session`, "POST", undefined, enteredCode, registration, locale, false, expectedPhone);
          if (alive.current && current === epoch.current) { markLoginUnconfirmed(false); return "accepted"; }
        } catch (error) {
          // These definite rejections cannot have issued a session. A typo can be corrected.
          if (error instanceof Error && ["invalid_code", "expired", "cancelled", "rate_limited", "phone_mismatch"].includes(error.message)) {
            markLoginUnconfirmed(false); return error.message;
          }
        }
        // A lost response may have created a session. Never automatically replay the write.
        const cleanup = await fetch("/api/shida/employment/logout/", { method: "POST", credentials: "same-origin", cache: "no-store" });
        if (cleanup.ok) markLoginUnconfirmed(false);
        return "uncertain";
      });
      if (!alive.current || current !== epoch.current) return;
      if (result === "accepted") { callback.current(); announcePersonalSessionChange(); void refreshPersonalPasskeyLabel(); }
      else if (result === "invalid_code") { setCodeError(true); setState("code"); }
      else { setChallenge(null); setState(["expired", "cancelled", "rate_limited", "phone_mismatch"].includes(result) ? result as State : "uncertain"); }
    } catch { if (alive.current && current === epoch.current) { setChallenge(null); setState("uncertain"); } }
    finally { submitting.current = false; }
  }
  async function cancel(reset = false) {
    const target = challenge?.challenge_ref;
    const current = ++epoch.current; read.current?.abort(); setChallenge(null); setCode(""); setState("creating");
    try {
      await authMutation(async () => {
        if (!alive.current || current !== epoch.current) return;
        if (reset) {
          const result = await fetch("/api/shida/employment/logout/", { method: "POST", credentials: "same-origin", cache: "no-store" });
          if (!result.ok) throw new Error();
          markLoginUnconfirmed(false);
        }
        if (target) await loginRequest(target, "DELETE", undefined, undefined, registration);
      });
      if (alive.current && current === epoch.current) {
        setState("cancelled");
        onCancelled?.();
      }
    } catch { if (alive.current && current === epoch.current) setState("uncertain"); }
  }
  const busy = state === "creating" || state === "exchanging";
  return <section className="candidate-login candidate-private-panel" lang={locale}>
    <h2>{registration?t.title:state==="code"||state==="exchanging"?design.verifyTitle:(whatsappOnly?heading:undefined)??design.title}</h2>{state!=="code"&&state!=="exchanging"&&<p>{registration?t.help:state==="idle"&&!whatsappOnly?design.intro:t.help}</p>}{!registration&&!whatsappOnly&&!["pending","code","exchanging","creating","uncertain"].includes(state)&&<><PasskeyLogin locale={locale} onAuthenticated={onAuthenticated}/><EmailLogin locale={locale} onAuthenticated={onAuthenticated}/></>}{registration && <><label htmlFor={eligibilityId} className="registration-consent"><input id={eligibilityId} type="checkbox" checked={eligible} onChange={event => setEligible(event.target.checked)}/><span>{registrationEligibility[locale]}</span></label><p>{registrationFlowCopy[locale].scope}</p></>}
    {state !== "idle" && state !== "code" && <p role="status" aria-live="polite">{state === "eligibility_required" ? residenceCopy[locale].ageError : t[state]}</p>}
    {state === "pending" && challenge && <>{challenge.whatsapp_url?<a className="button button-primary" href={challenge.whatsapp_url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{t.open}</a>:<p>{registrationResumeCopy[locale].pending}</p>}<button className="button button-secondary" type="button" onClick={() => void cancel()}>{challenge.whatsapp_url?t.cancel:design.restart}</button></>}
    {(state === "code" || state === "exchanging") && <form className="candidate-form" onSubmit={verify}>
      <p>{verificationHelp(locale)}</p>
      <label htmlFor={codeId}>{t.codeLabel}</label>
      <VerificationInput key={challenge?.challenge_ref} locale={locale} autoFocus id={codeId} errorId={codeError?codeId+"-error":undefined} label={t.codeLabel} value={code} disabled={busy} invalid={codeError} onCode={value=>{setCode(value);setCodeError(false);}}/>{challenge&&<p className="auth-expiry">{design.expires} {new Date(challenge.expires_at).toLocaleTimeString(locale,{hour:"2-digit",minute:"2-digit"})}.</p>}
      {codeError && <p id={`${codeId}-error`} role="alert">{t.invalidCode}</p>}
      <button className="button button-primary" type="submit" disabled={busy || (registration && !eligible) || !/^[0-9]{6}$/.test(code)}>{busy ? t.exchanging : registration?t.verify:design.verify}</button>
      <button className="button button-secondary" type="button" disabled={busy} onClick={() => void cancel()}>{design.restart}</button>
    </form>}
    {state === "uncertain" ? <button className="button button-secondary" type="button" onClick={() => void cancel(true)}>{t.reset}</button> : !["pending", "code", "exchanging"].includes(state) && <button className="button button-secondary auth-method" type="button" disabled={busy || registration && !eligible} onClick={() => void start()}>{state === "idle"&&!registration ? <><SpaceIcon name="whatsapp"/>{design.whatsapp}<span aria-hidden="true">›</span></> : state === "idle"?t.start:busy ? t[state] : t.retry}</button>}
    {onCancelled && !busy && !["pending","code","uncertain"].includes(state) && <button className="button button-secondary" type="button" onClick={() => void cancel()}>{t.cancel}</button>}
    {!registration && !whatsappOnly && process.env.NEXT_PUBLIC_SHIDA_WEB_REGISTRATION_ENABLED === "true" && <p className="login-register">{r.noAccount} <a href={`${locale === "en" ? "" : `/${locale}`}/shida/register/?returnTo=${encodeURIComponent(registrationDestination)}`}>{r.signup}</a></p>}
    {!registration&&!whatsappOnly&&<p><a href={`${locale==='en'?'':`/${locale}`}/shida/space?view=recovery`}>{mySpaceCopy[locale].lost}</a></p>}
  </section>;
}
