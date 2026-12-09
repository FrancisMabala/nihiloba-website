"use client";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { PersonalWhatsAppLogin } from "./personal-whatsapp-login";
import { authMutation, markLoginUnconfirmed, loginUnconfirmed, LOGIN_EVENT } from "../../lib/personal-login-browser";
import {resumeRegistrationChallenge,type ResumedChallenge} from '../../lib/registration/challenge-resume';
import {registrationResumeCopy} from '../../lib/registration/resume-copy';
import { announcePersonalSessionChange, PERSONAL_SESSION_EVENT } from "../../lib/personal-session-browser";
import { registrationCopy, existingAccountContinue, registrationFlowCopy, privacyAcknowledgement, type RegistrationLocale } from "../../lib/registration/copy";
import { onboardingText, catalogLabel } from "../../lib/registration/onboarding-copy";
import "./registration.css";
import {SpaceIcon} from "./account-space-icon";
import {RegistrationLocation,profileLocationFields} from "./registration-location";
import {countryName} from "../../lib/account-design-copy";
import {addressCopy} from "../../lib/registration/address-copy";
import {RegistrationCountry} from "./registration-country";
import {locationCopy} from "../../lib/registration/location-copy";
import {profileLabel,registrationLanguages} from "../../lib/registration/profile-copy";
import { registrationReturnPath } from "../../lib/registration/return-path";
import { FORM_DRAFT_KEY, FORM_DRAFT_TTL, parseLocalDraft, internationalPhone } from "../../lib/registration/local-draft";
import { refinementCopy } from "../../lib/registration/refinement-copy";
import {residenceCopy,residenceKeys} from '../../lib/registration/residence-copy';
import {directBusinessRegistration} from '../../lib/registration/business-entry';

const subscribeHydration = () => () => {};
type Kind = "personal" | "business";
type Document = { document_type: string; version: string; url: string | null; accepted: boolean };
type Draft = { onboarding_ref: string | null; revision: number | null; status: string; existing_account?: boolean; creator_residence_required?:boolean; language?:RegistrationLocale;
  values: Record<string, string | null>; legal?: Document[]; legal_documents?: Document[]; remaining_fields: string[];
  required_fields?: string[]; organization_types?: string[]; sectors?: string[]; blockers?: string[]; can_complete?: boolean; completion_ready?: boolean };
class RegistrationError extends Error { constructor(public code: string, public fields: string[] = []) { super(code); } }
async function request(path: string, method = "GET", body?: unknown, signal?:AbortSignal): Promise<Draft> {
  const response = await fetch(`/api/shida/registration/${path}/`, { method, credentials: "same-origin", cache: "no-store", signal,
    ...(body !== undefined ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) });
  const data = await response.json();
  if (!response.ok) throw new RegistrationError(data.error?.code ?? "unavailable", data.error?.fields ?? []);
  return data;
}
const businessGroups = [["name", "organization_type", "custom_organization_type", "sector"], ["personal_name", "country_code", "city"], ["commune_or_municipality", "street_or_avenue", "building_or_parcel", "quartier_or_area", "landmark"]];
export function RegistrationWizard({ locale:initialLocale, catalogs }: { locale: RegistrationLocale; catalogs: {organization_types:string[];sectors:string[]} | null }) {
  const router = useRouter();
  const [locale,setLocale]=useState<RegistrationLocale>(initialLocale);
  const restoredOnce=useRef(false);
  const serverRestoreStarted=useRef(false);
  const serverRestoreInFlight=useRef(false);
  const [resumedChallenge,setResumedChallenge]=useState<ResumedChallenge|null>(null);
  const [uncertainRecovery,setUncertainRecovery]=useState(false);
  const hydrated = useSyncExternalStore(subscribeHydration, () => true, () => false);
  const t = registrationCopy[locale], flow = registrationFlowCopy[locale], label = (key: string):string => key.startsWith('residence_') ? (key==='residence_country_code'?residenceCopy[locale].country:key==='residence_city'?residenceCopy[locale].city:addressCopy[locale][key.slice(10) as keyof typeof addressCopy.en]??residenceCopy[locale].title) : key==='country_code'?(kind==='personal'?residenceCopy[locale].country:residenceCopy[locale].organizationCountry):key==='city'?(kind==='personal'?residenceCopy[locale].city:residenceCopy[locale].organizationCity):profileLabel(locale,key) ?? (key in addressCopy[locale]?addressCopy[locale][key as keyof typeof addressCopy.en]:key === "country_code" ? locationCopy[locale].country : key === "area" ? t.area : onboardingText(locale, key));
  const r = refinementCopy[locale];
  const [phone,setPhone]=useState(""),[storageFailed,setStorageFailed]=useState(false),[localReady,setLocalReady]=useState(false);
  const expiry=useRef(0);
  const base = locale === "en" ? "/shida" : `/${locale}/shida`;
  const [kind, setKind] = useState<Kind>("personal"), [step, setStep] = useState(1), [group, setGroup] = useState(0);
  const [draft, setDraft] = useState<Draft | null>(null), [values, setValues] = useState<Record<string,string>>({});
  const [decisions, setDecisions] = useState<Record<string,string>>({}), [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(""), [fields, setFields] = useState<string[]>([]), [confirmCancel, setConfirmCancel] = useState(false), [saved, setSaved] = useState(false);
  const lock = useRef(false), current = useRef<Draft | null>(null), heading = useRef<HTMLHeadingElement>(null);
  const autosave = useRef<Promise<void> | null>(null), actorEpoch = useRef(0), primaryIntent = useRef(false);
  // This form is untrusted content, never an actor-owned draft before verification.
  const unverified = useRef<Record<string,string> | null>(null);
  useEffect(() => () => { ++actorEpoch.current; }, []);
  const apply = (next: Draft) => { if(next.language)setLocale(next.language); current.current = next; setDraft(next); setValues(Object.fromEntries(Object.entries(next.values ?? {}).map(([k,v]) => [k,v ?? ""]))); setDecisions({}); };
  const sections = kind === "personal" ? [draft?.values.personal_name && !draft.values.first_name ? ["personal_name"] : ["first_name","family_name","additional_name"]] : businessGroups.map(section=>section.flatMap(key=>key==="personal_name"?(draft?.values.personal_name?["personal_name"]:["first_name","family_name","additional_name"]):[key]));
  const groups = [kind==="personal"?[...sections.flat(),...profileLocationFields]:[...sections.flat(),...residenceKeys.map(key=>`residence_${key}`)]];
  const legalStep = groups.length, reviewStep = groups.length + 1;
  const documents = draft?.legal ?? draft?.legal_documents ?? [];
  const terminal = ["cancelled", "expired"].includes(draft?.status ?? "");
  const existing = kind === "personal" && draft?.existing_account;
  const documentName = (key: string) => key === "SHIDA_TERMS_OF_USE" ? t.terms : key === "SHIDA_PRIVACY_POLICY" ? t.privacy : t.businessTerms;
  const documentUrl = (document: Document) => {
    if (!document.url?.startsWith("https://")) return null;
    try {
      const url = new URL(document.url);
      if (locale !== "en" && url.hostname === "nihiloba.com") {
        const paths: Record<string,string> = {SHIDA_TERMS_OF_USE:"/fr/shida/conditions",SHIDA_PRIVACY_POLICY:"/fr/shida/confidentialite",SHIDA_BUSINESS_TERMS:"/fr/shida/business/conditions"};
        if (paths[document.document_type] && /^(1\.0|1\.1|1\.2)$/.test(document.version)) return `${url.origin}${paths[document.document_type]}/${document.version}`;
      }
      return document.url;
    } catch { return null; }
  };
  function recover(error: unknown) {
    setSaved(false);
    if (error instanceof RegistrationError) {
      setFields(error.fields);
      if (error.code === "unauthorized") { setStep(2); setMessage(current.current ? t.unauthorized : ""); return; }
      if (["stale_onboarding","legal_version_changed","onboarding_completed","onboarding_expired","onboarding_cancelled"].includes(error.code)) { setMessage(t.changed); return; }
      if (error.fields.length) { setMessage(onboardingText(locale,"invalid")); return; }
      if (error.code === "organization_name_conflict") { setMessage(onboardingText(locale,error.code)); return; }
    }
    setMessage(t.error);
  }
  async function load(start = false) {
    if (lock.current) return;
    const epoch = actorEpoch.current;
    lock.current = true; setBusy(true); setMessage("");
    try {
      let next = await request(kind);
      if (epoch !== actorEpoch.current) return;
      const fresh = next.status === "not_started";
      if (start || next.status === "not_started") next = await request(kind,"POST",{ language: locale });
      if (epoch !== actorEpoch.current) return;
      const local = unverified.current;
      const importLocal = fresh && local && next.revision === 1 && !Object.entries(next.values ?? {}).some(([key,value]) => value && !(kind === "business" && ["personal_name","first_name","family_name","additional_name"].includes(key)));
      // Never replace a saved cross-channel draft or an existing identity with local input.
      if (importLocal && !next.existing_account && next.onboarding_ref) {
        apply(next);
        setStep(3); setGroup(0);
        try {
          const missingValues = Object.fromEntries(Object.entries(local).filter(([key]) => !next.values[key] && !(kind==='business'&&key.startsWith('residence_')&&!next.creator_residence_required) && !(kind==="business" && next.values.personal_name && ["personal_name","first_name","family_name","additional_name"].includes(key))));
          next = await request(`${kind}/${next.onboarding_ref}`,"PATCH",{revision:next.revision,language:locale,values:missingValues});
        } catch (error) {
          if (epoch !== actorEpoch.current) return;
          setValues(local); unverified.current = null; recover(error); return;
        }
      }
      if (epoch !== actorEpoch.current) return;
      unverified.current = null;
      try { sessionStorage.removeItem(FORM_DRAFT_KEY); } catch {}
      apply(next); setStep(3); setGroup(next.existing_account ? (next.legal ?? next.legal_documents ?? []).every(document => document.accepted) ? reviewStep : legalStep : 0);
      if (importLocal && !next.remaining_fields.length) setGroup(legalStep);
      else if (local && !next.existing_account) setMessage(flow.savedWins);
    } catch(error) { if (epoch === actorEpoch.current) recover(error); }
    finally { lock.current = false; setBusy(false); }
  }
  useEffect(() => { let alive=true;queueMicrotask(()=>{if(!alive||restoredOnce.current)return;restoredOnce.current=true;expiry.current=Date.now()+FORM_DRAFT_TTL;try {
    const restored=parseLocalDraft(sessionStorage.getItem(FORM_DRAFT_KEY));
    const employer=new URLSearchParams(window.location.search).get("employer");
    if(employer&&/^ORGDIR_[A-Za-z0-9_-]{1,64}$/.test(employer)&&restored?.kind!=="business"){setKind("business");}
    else if(restored){if(restored.language)setLocale(restored.language);setKind(restored.kind);setValues(restored.values);setPhone(restored.phone);expiry.current=restored.expires;setStep(Object.keys(restored.values).length?4:1);setMessage(r.restored);}
    else sessionStorage.removeItem(FORM_DRAFT_KEY);
  }catch{setStorageFailed(true);}setLocalReady(true);});return()=>{alive=false;}; }, [r.restored]);
  useLayoutEffect(()=>{if(!localReady || ![1,2,4].includes(step) || draft)return;
    try {if(!phone&&!Object.values(values).some(Boolean)&&locale===initialLocale&&kind==="personal"){sessionStorage.removeItem(FORM_DRAFT_KEY);return;}sessionStorage.setItem(FORM_DRAFT_KEY,JSON.stringify({version:1,expires:expiry.current,kind,values,phone,language:locale}));queueMicrotask(()=>setStorageFailed(false));}catch{queueMicrotask(()=>setStorageFailed(true));}
  },[localReady,step,draft,kind,values,phone,locale,initialLocale]);
  useEffect(()=>{
    if(!localReady)return;
    let stopped=false;
    const controller=new AbortController();
    queueMicrotask(()=>{
      if(stopped||serverRestoreStarted.current)return;
      serverRestoreStarted.current=true;
      serverRestoreInFlight.current=true;
      const epoch=actorEpoch.current;
      const active=()=>!stopped&&epoch===actorEpoch.current;
      const deadline=setTimeout(()=>controller.abort(),15000);
      setBusy(true);
      void(async()=>{
        try{
          // Never retry a potentially completed exchange or trust a local actor.
          if(loginUnconfirmed()){setUncertainRecovery(true);setStep(2);return;}
          let canonical:Draft|null=null;
          try{canonical=await authMutation(async()=>{
            if(!active()||controller.signal.aborted)throw new Error('cancelled');
            if(loginUnconfirmed())throw new RegistrationError('uncertain');
            return request(kind,'GET',undefined,controller.signal);
          },controller.signal);}catch(error){
            if(!(error instanceof RegistrationError)||error.code!=='unauthorized')throw error;
          }
          if(!active())return;
          if(canonical&&canonical.status!=='not_started'){
            apply(canonical);unverified.current=null;setStep(3);
            setGroup(canonical.existing_account?(canonical.legal??canonical.legal_documents??[]).every(document=>document.accepted)?reviewStep:legalStep:0);
            try{sessionStorage.removeItem(FORM_DRAFT_KEY);}catch{}
            setMessage('');return;
          }
          const resumed=await resumeRegistrationChallenge(controller.signal);
          if(!active()||!resumed)return;
          unverified.current=Object.keys(values).length?values:null;
          setResumedChallenge(resumed);setLocale(resumed.language);setStep(2);
          setMessage(registrationResumeCopy[resumed.language].restored);
        }catch{if(active())setMessage(t.error);}
        finally{clearTimeout(deadline);serverRestoreInFlight.current=false;if(active())setBusy(false);}
      })();
    });
    return()=>{stopped=true;controller.abort();};
    // One recovery after local draft restoration. Later changes are explicit user actions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[localReady]);
  useEffect(()=>{
    const clear=()=>{++actorEpoch.current;unverified.current=null;current.current=null;try{sessionStorage.removeItem(FORM_DRAFT_KEY);}catch{}setDraft(null);setResumedChallenge(null);setUncertainRecovery(false);setBusy(false);setValues({});setPhone("");setDecisions({});setStep(1);setMessage(t.unauthorized);};
    const local=()=>{if(!lock.current)clear();};
    const login=()=>{if(serverRestoreInFlight.current)clear();};
    const storage=(event:StorageEvent)=>{if(event.key===PERSONAL_SESSION_EVENT)clear();else if(event.key===LOGIN_EVENT)login();};
    window.addEventListener(PERSONAL_SESSION_EVENT,local);window.addEventListener(LOGIN_EVENT,login);window.addEventListener("storage",storage);
    return()=>{window.removeEventListener(PERSONAL_SESSION_EVENT,local);window.removeEventListener(LOGIN_EVENT,login);window.removeEventListener("storage",storage);};
  },[step,t.unauthorized]);
  useLayoutEffect(() => { heading.current?.focus({preventScroll:true});heading.current?.scrollIntoView({behavior:"instant",block:"nearest"}); }, [step, group, confirmCancel]);
  const dirty = step === 4 || step === 2 && !draft ? storageFailed && Object.values(values).some(Boolean) : draft && Object.entries(values).some(([key,value]) => value !== (draft.values[key] ?? ""));
  useEffect(() => {
    const prevent = (event: BeforeUnloadEvent) => { if (dirty) { event.preventDefault(); event.returnValue = ""; } };
    window.addEventListener("beforeunload",prevent); return () => window.removeEventListener("beforeunload",prevent);
  }, [dirty]);
  async function save(advance: boolean, submitted = values) {
    const epoch = actorEpoch.current;
    const edits = Object.fromEntries(Object.entries(submitted).filter(([k,v]) => v !== (draft?.values[k] ?? "")));
    if (autosave.current) await autosave.current;
    if (epoch !== actorEpoch.current) return;
    const state = current.current;
    if (!state || lock.current || terminal) return;
    lock.current = true; setBusy(true); setMessage(""); setFields([]); setSaved(false);
    try {
      const changed = edits;
      let next = state;
      if (existing) {
        if (advance && group === legalStep) next = await request("personal/consent","POST",{language:locale,accept_documents:decisions});
      } else if (Object.keys(changed).length || advance && Object.keys(decisions).length) {
        next = await request(`${kind}/${state.onboarding_ref}`,"PATCH",{revision:state.revision,language:locale,values:changed,...(advance ? {accept_documents:decisions} : {})});
      }
      if (epoch !== actorEpoch.current) return;
      apply(next); setSaved(true);
      if (advance) {
        const missing = (groups[group] ?? []).filter(key => next.remaining_fields.includes(key));
        if (missing.length) { setFields(missing); setMessage(onboardingText(locale,"invalid")); }
        else if (group === legalStep && (next.legal ?? next.legal_documents ?? []).some(d => !d.accepted)) setMessage(onboardingText(locale,"invalid"));
        else setGroup(Math.min(group + 1,reviewStep));
      }
    } catch(error) { recover(error); }
    finally { lock.current = false; setBusy(false); }
  }
  function saveField(key: string, value: string) {
    const epoch = actorEpoch.current;
    const state = current.current;
    if (primaryIntent.current || !state?.onboarding_ref || lock.current || autosave.current || terminal || existing || value === (state.values[key] ?? "") || !value.trim() && key !== "area") return;
    setSaved(false);
    autosave.current = (async () => {
      try {
        const next = await request(`${kind}/${state.onboarding_ref}`,"PATCH",{revision:state.revision,language:locale,values:{[key]:value}});
        if (epoch !== actorEpoch.current) return;
        current.current = next; setDraft(next);
        setValues(previous => Object.fromEntries(Object.entries({...next.values,...previous}).map(([field,currentValue]) => [field,
          field === key && currentValue === value || currentValue === (state.values[field] ?? "") ? next.values[field] ?? "" : currentValue ?? ""])));
        setSaved(true);
      } catch(error) { recover(error); }
      finally { autosave.current = null; }
    })();
  }
  async function complete() {
    const state = current.current; if (!state || lock.current) return;
    const epoch = actorEpoch.current;
    lock.current = true; setBusy(true); setMessage("");
    try {
      await authMutation(async () => {
        if (epoch !== actorEpoch.current) return;
        if (!existing && state.status !== "completed") await request(`${kind}/${state.onboarding_ref}/complete`,"POST",{revision:state.revision});
        if (epoch !== actorEpoch.current) return;
        markLoginUnconfirmed(true);
        await request("finish/session","POST",{});
        if (epoch !== actorEpoch.current) return;
        markLoginUnconfirmed(false); announcePersonalSessionChange();
      if (kind === "personal") router.push(registrationReturnPath(new URLSearchParams(window.location.search).get("returnTo"), `${base}/space/`));
      else {
        const grant = await request("business-handoff","POST",{}) as unknown as {token:string};
        if (epoch !== actorEpoch.current) return;
        if (!/^[A-Za-z0-9_-]{32,128}$/.test(grant.token)) throw new Error();
        const form = document.createElement("form"); form.method = "POST"; form.action = "https://business.nihiloba.com/handoff";
        const employer=new URLSearchParams(window.location.search).get("employer");
        for (const [name,value] of Object.entries({token:grant.token,language:locale,...(employer&&/^ORGDIR_[A-Za-z0-9_-]{1,64}$/.test(employer)?{employer}:{})})) { const field = document.createElement("input");field.type="hidden";field.name=name;field.value=value;form.appendChild(field); }
        document.body.appendChild(form); form.submit(); form.remove();
      }
      });
    } catch(error) { if (epoch === actorEpoch.current) recover(error); }
    finally { lock.current = false; setBusy(false); }
  }
  async function cancel() {
    const state = current.current; if (!state || lock.current) return;
    lock.current = true; setBusy(true);
    try { apply(await request(`${kind}/${state.onboarding_ref}/cancel`,"POST",{revision:state.revision})); setConfirmCancel(false); }
    catch(error) { recover(error); }
    finally { lock.current = false; setBusy(false); }
  }
  const progress = step===4?2:step===2?3:step===3?4:1;
  const visible = (groups[group] ?? []).filter(key => !key.startsWith('residence_')&&!(kind==="personal"&&profileLocationFields.includes(key))).filter(key => key !== "custom_organization_type" || values.organization_type === "other");
  const residence = <fieldset className="registration-section"><legend>{residenceCopy[locale].title}</legend><RegistrationLocation prefix="creator-residence" values={Object.fromEntries(residenceKeys.map(key=>[key,values[`residence_${key}`]??'']))} onChange={next=>setValues(previous=>({...previous,...Object.fromEntries(Object.entries(next).map(([key,value])=>[`residence_${key}`,value]))}))} locale={locale} required/></fieldset>;
  return <div className="registration-shell" lang={locale}>
    <section className="registration-card" data-step={progress} aria-busy={busy}>
      <a href={`${base}/`} className="registration-brand"><small>NIHILOBA</small><strong>SHIDA</strong></a>
      <div className="registration-progress-row"><p className="registration-progress">{t.step} {progress} {t.of} 4</p>
      <div className="registration-steps" aria-hidden="true">{[1,2,3,4].map(index=><span key={index} className={index===progress?"current":index<progress?"complete":""}/>)}</div></div>
      <h1 ref={heading} tabIndex={-1}>{step === 1 ? t.title : step === 2 ? t.verify : step === 4 ? t.profile : group === reviewStep ? t.review : group === legalStep ? onboardingText(locale,"terms") : t.profile}</h1>
      {message && <div role="alert"><p>{message}</p>{message === t.changed && <button type="button" className="button button-secondary" disabled={busy} onClick={()=>void load()}>{t.reload}</button>}</div>}
      {step === 1 && <><p>{t.choice}</p><label htmlFor="registration-language">{profileLabel(locale,"preferred_language")}</label><select id="registration-language" disabled={!hydrated || !localReady || busy} value={locale} onChange={event=>setLocale(event.target.value as RegistrationLocale)}>{registrationLanguages.map(language=><option key={language.code} value={language.code}>{language.name}</option>)}</select><fieldset className="registration-choices" disabled={!hydrated || !localReady || busy}><legend className="sr-only">{t.choice}</legend>{(["personal","business"] as const).map(value => <label key={value} className={kind === value ? "selected" : ""}><input type="radio" name="account-kind" value={value} checked={kind === value} onChange={()=>{setKind(value);setValues({});unverified.current=null;try{sessionStorage.setItem("shida-registration-choice",value);}catch{}}}/><SpaceIcon name={value==="personal"?"people":"business"}/><span><strong>{t[value]}</strong><small>{value === "personal" ? t.personalHelp : t.businessHelp}</small></span></label>)}</fieldset><button className="button button-primary" disabled={!hydrated || !localReady || busy} onClick={()=>{const destination=kind==='business'?directBusinessRegistration(locale,new URLSearchParams(window.location.search).get('employer')):null;if(destination){window.location.assign(destination);return;}setGroup(0);setMessage("");setStep(4);}}>{t.next}</button><button type="button" className="registration-text-button" disabled={!hydrated || !localReady || busy} onClick={()=>{unverified.current=null;setPhone("");setStep(2);void load();}} >{t.resume}</button><a href={`${base}/space/`} onClick={event=>{event.preventDefault();router.push(registrationReturnPath(new URLSearchParams(window.location.search).get("returnTo"),`${base}/space/`));}}>{t.signin}</a></>}
      {step === 4 && <form onSubmit={event=>{event.preventDefault();if(busy)return;const normalized=internationalPhone(phone);if(!normalized){setMessage(r.invalidPhone);return;}setPhone(normalized);setMessage("");unverified.current={...values};setStep(2);}}>
        <p role="status" className="registration-draft-hint">{storageFailed?r.storageFailed:r.draft}</p>
        {kind === "business" && !catalogs ? <p role="alert">{flow.catalogError}</p> : <fieldset className="registration-fields" disabled={busy}>
          <legend>{t.profile}</legend>
          {sections.map((section,index)=><fieldset className="registration-section" data-section={section.includes("first_name")?"names":undefined} key={index}><legend>{kind==="business"?[r.business,r.personal,r.location][index]:r.sections[index]}</legend>{section.filter(key=>key!=="custom_organization_type"||values.organization_type==="other").map(key=>{const options=key==="organization_type"?catalogs?.organization_types:key==="sector"?catalogs?.sectors:null;
            const required=!["additional_name","area","quartier_or_area","landmark"].includes(key);
            return <div key={key}><label htmlFor={`registration-${key}`}>{label(key)} <small>{required?r.required:r.optional}</small></label>{key==="country_code"?<RegistrationCountry id={`registration-${key}`} value={values[key]??""} onChange={value=>setValues(previous=>({...previous,[key]:value}))} locale={locale} required={required}/>:options?<select id={`registration-${key}`} name={key} required value={values[key]??""} onChange={event=>setValues({...values,[key]:event.target.value})}><option value="">{onboardingText(locale,"choose")}</option>{options.map(value=><option key={value} value={value}>{catalogLabel(locale,value)}</option>)}</select>:<input id={`registration-${key}`} name={key} required={required} maxLength={["first_name","family_name","additional_name"].includes(key)?100:500} autoComplete={key==="first_name"?"given-name":key==="family_name"?"family-name":key==="additional_name"?"additional-name":key==="personal_name"?"name":key==="city"?"address-level2":"off"} value={values[key]??""} onChange={event=>setValues({...values,[key]:event.target.value})}/>}</div>;
          })}</fieldset>)}
          {kind==="personal"&&<fieldset className="registration-section"><legend>{r.location}</legend><RegistrationLocation prefix="registration" values={values} onChange={setValues} locale={locale} required/></fieldset>}
          {kind==='business'&&residence}
          <fieldset className="registration-section registration-contact"><legend>{r.contact}</legend><div><label htmlFor="registration-phone">{r.phone} <small>{r.required}</small></label><input id="registration-phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={40} required value={phone} onChange={event=>setPhone(event.target.value)} aria-describedby="registration-phone-help"/><small id="registration-phone-help">{r.phoneHelp}</small></div></fieldset>
        </fieldset>}
        <div className="registration-actions"><button type="button" className="button button-secondary" disabled={busy} onClick={()=>setStep(1)}>{t.back}</button><button type="submit" className="button button-primary" disabled={busy||kind==="business"&&!catalogs}>{t.next}</button></div>
        <button type="button" className="registration-text-button" disabled={busy} onClick={()=>{try{sessionStorage.removeItem(FORM_DRAFT_KEY);}catch{}setValues({});setPhone("");unverified.current=null;expiry.current=Date.now()+FORM_DRAFT_TTL;setStep(1);setMessage("");}}>{r.discard}</button>
      </form>}
      {step === 2 && <>{busy ? <p role="status">{t.loading}</p> : <PersonalWhatsAppLogin locale={locale} registration initialChallenge={resumedChallenge} initialUncertain={uncertainRecovery} expectedPhone={internationalPhone(phone)??undefined} heading={t.verify} onAuthenticated={()=>{setResumedChallenge(null);setUncertainRecovery(false);void load();}}/>}<button className="button button-secondary" disabled={busy} onClick={()=>{setResumedChallenge(null);setStep(unverified.current?4:1);setMessage("");}}>{t.back}</button></>}
      {step === 3 && draft && (terminal ? <><p>{t.cancelled}</p><button className="button button-primary" disabled={busy} onClick={()=>void load(true)}>{t.restart}</button></> : confirmCancel ? <><p>{t.cancelQuestion}</p><button className="button button-secondary" disabled={busy} onClick={()=>setConfirmCancel(false)}>{t.back}</button><button className="button button-primary" disabled={busy} onClick={()=>void cancel()}>{t.cancel}</button></> : <>
        {existing && <div className="registration-existing"><SpaceIcon name="shield"/><p>{t.existing}</p></div>}
        {draft.status === "completed" && !existing ? <><p>{t.completed}</p><button className="button button-primary" disabled={busy} onClick={()=>void complete()}>{t.finish}</button></> : <form onSubmit={event=>{event.preventDefault();const submitted={...values,...Object.fromEntries(new FormData(event.currentTarget).entries())} as Record<string,string>;void(group === reviewStep ? complete() : save(true,submitted));}}>
          <fieldset disabled={busy} className="registration-fields">
            {visible.map(key => { const options = key === "organization_type" ? draft.organization_types : key === "sector" ? draft.sectors : null;
              return <div key={key}><label htmlFor={`registration-${key}`}>{label(key)}</label>{key==="country_code"?<RegistrationCountry id={`registration-${key}`} value={values[key]??""} onChange={value=>{setValues(previous=>({...previous,[key]:value}));setSaved(false);}} locale={locale}/>:options ? <select id={`registration-${key}`} name={key} value={values[key] ?? ""} aria-invalid={fields.includes(key)} onBlur={e=>saveField(key,e.target.value)} onChange={e=>{setValues({...values,[key]:e.target.value});setSaved(false);}}><option value="">{onboardingText(locale,"choose")}</option>{options.map(value=><option value={value} key={value}>{catalogLabel(locale,value)}</option>)}</select> : <input id={`registration-${key}`} name={key} value={values[key] ?? ""} maxLength={["first_name","family_name","additional_name"].includes(key)?100:500} autoComplete={key==="first_name"?"given-name":key==="family_name"?"family-name":key==="additional_name"?"additional-name":key === "personal_name" ? "name" : key === "city" ? "address-level2" : "off"} aria-invalid={fields.includes(key)} onBlur={e=>saveField(key,e.target.value)} onChange={e=>{setValues({...values,[key]:e.target.value});setSaved(false);}}/>}{fields.includes(key) && <p className="form-error">{onboardingText(locale,"invalid")}</p>}</div>;
            })}
            {kind==="personal"&&group===0&&!existing&&<RegistrationLocation prefix="registration" values={values} onChange={next=>{setValues(next);setSaved(false);}} locale={locale} required={Boolean(values.first_name)}/>}
            {kind==='business'&&group===0&&draft.creator_residence_required&&residence}
            {group === legalStep && documents.filter(document=>!document.accepted).map(document=><label className="registration-consent" key={document.document_type}><input type="checkbox" checked={document.accepted || decisions[document.document_type] === document.version} disabled={document.accepted || !documentUrl(document)} onChange={e=>{const next={...decisions};if(e.target.checked)next[document.document_type]=document.version;else delete next[document.document_type];setDecisions(next);}}/><span>{document.document_type === "SHIDA_PRIVACY_POLICY" ? privacyAcknowledgement[locale] : t.consent} {documentUrl(document) ? <a href={documentUrl(document)!} target="_blank" rel="noopener noreferrer">{documentName(document.document_type)} · {document.version}{locale === "ln" || locale === "sw" ? " (FR)" : ""}</a> : <>{documentName(document.document_type)} · {document.version} — {onboardingText(locale,"unavailable")}</>}</span></label>)}
            {group === reviewStep && <dl className="registration-review">{Object.entries(draft.values).filter(([key,v])=>v && !(key==="personal_name"&&draft.values.first_name)).map(([key,value])=><div key={key}><dt>{label(key)}</dt><dd>{key === "organization_type" || key === "sector" ? catalogLabel(locale,value!) : key==="country_code"?countryName(locale,value):key==="preferred_language"?registrationLanguages.find(language=>language.code===value)?.name||value:value}</dd></div>)}</dl>}
          </fieldset>
          <p role="status" className="registration-save">{busy ? t.saving : saved ? t.saved : ""}</p>
          <div className="registration-actions">{group > (existing ? legalStep : 0) && <button type="button" className="button button-secondary" disabled={busy} onClick={()=>setGroup(group-1)}>{t.back}</button>}<button className="button button-primary" disabled={busy || message === t.changed} onPointerDown={()=>{primaryIntent.current=true;}} onPointerCancel={()=>{primaryIntent.current=false;}} onClick={()=>{primaryIntent.current=false;}} type="submit">{group === reviewStep ? existing ? existingAccountContinue[locale] : t.finish : t.next}</button></div>
          {dirty && <button className="button button-secondary" type="button" disabled={busy} onClick={()=>void save(false)}>{onboardingText(locale,"save")}</button>}
        </form>}
        {!existing && draft.status !== "completed" && <button type="button" className="registration-text-button" disabled={busy} onClick={()=>setConfirmCancel(true)}>{t.cancel}</button>}
        <a href={`${base}/space/`}>{t.later}</a>
      </>)}
    </section>
  </div>;
}
