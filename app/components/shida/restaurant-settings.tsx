'use client';

import {useEffect, useRef, useState} from 'react';
import {DashboardApiError, request} from '../../lib/restaurant-seller-browser';
import type {Establishment} from '../../lib/restaurant-seller';
import {settingsCopy} from '../../lib/restaurant-settings-copy';
import {refinementCopy} from '../../lib/restaurant-refinement-copy';
import {reservationDesignText} from '../../lib/restaurant-reservation-design-copy';
import {useWorkDraft, useWorkRequest} from '../../lib/restaurant-work';
import {workText} from '../../lib/restaurant-work-copy';
import type {RestaurantLocale} from '../../services/shida/restaurants-client';
import {RestaurantIntake} from './restaurant-intake';
import {RestaurantGuestAutoAccept} from './restaurant-guest-auto-accept';
import './restaurant-settings.css';

const requirements = ['seated', 'hours', 'timezone', 'publication', 'access'] as const;
type Requirement = typeof requirements[number];
type ReservationSetting = {enabled: boolean; available: boolean; revision: number};
type ReservationOverview = ReservationSetting & {can_configure: boolean; requirements: Requirement[]};
const copy = {
 en: {title:'Orders and reservations', loading:'Checking reservation settings…', unavailable:'Unavailable', back:'Back to reservations', qr:'QR availability follows your collection settings. Choose how incoming QR orders are accepted here. Preparation is set per dish in the menu.', manual:'You confirm every reservation request.'},
 fr: {title:'Commandes et réservations', loading:'Vérification des réglages de réservation…', unavailable:'Indisponible', back:'Retour aux réservations', qr:'La disponibilité des commandes par QR suit les réglages du retrait. Choisissez ici comment accepter ces commandes. La préparation se règle par plat dans le menu.', manual:'Vous confirmez chaque demande de réservation.'},
 ln: {title:'Ba commandes mpe ba réservation', loading:'Tozali kotala mabongisi ya ba réservation…', unavailable:'Ezali te', back:'Zongá na ba réservation', qr:'Commandes na QR elandaka mabongisi ya Retrait. Poná awa ndenge ya kondima yango. Préparation ebongisamaka mpo na bilei mokomoko na Menu.', manual:'Ondimaka bosengi mokomoko ya réservation.'},
 sw: {title:'Maagizo na nafasi', loading:'Inakagua mipangilio ya nafasi…', unavailable:'Haipatikani', back:'Rudi kwenye nafasi', qr:'Upatikanaji wa maagizo ya QR unafuata mipangilio ya kuchukua. Chagua hapa jinsi ya kuyakubali. Maandalizi hupangwa kwa kila chakula kwenye menyu.', manual:'Unathibitisha kila ombi la nafasi.'},
} as const;


type Props = {
 path: string; binding: string; locale: RestaurantLocale; establishment: Establishment;
 capabilities: string[]; capabilitiesKnown: boolean; onOpen: (tab: string) => void; onSeated: () => void;
 onFailure: (error: unknown) => void; onIntakeSaved?: () => void;
 focusService?: 'pickup'|'delivery'|null; fromCalendar?: boolean;
};

export function RestaurantSettings(props: Props) {
 const {path,binding,locale,establishment,capabilities,capabilitiesKnown,onOpen,onSeated,onFailure,onIntakeSaved,focusService,fromCalendar} = props;
 const c = settingsCopy[locale], local = copy[locale];
 const canEdit = establishment.actions.includes('edit');
 const seatedKnown = typeof establishment.profile.service_modes === 'string';
 const seated = establishment.profile.service_modes?.split(',').some(mode => mode.trim().toLowerCase() === 'eat_there');
 return <div className="rst-settings" lang={locale}>
  <h2>{local.title}</h2>
  {!fromCalendar && <>
   <section className="rst-settings-section">
    <h3>{refinementCopy[locale].seated}</h3>
    <p>{refinementCopy[locale].seatedHelp}</p>
    <p><strong>{seatedKnown ? seated ? c.on : c.off : c.unknown}</strong></p>
    {canEdit && <button type="button" onClick={onSeated}>{c.edit}</button>}
   </section>
   {canEdit && <>
    <RestaurantIntake path={path} binding={binding} locale={locale} timezone={establishment.profile.timezone_name} onOpen={onOpen} onFailure={onFailure} onSaved={onIntakeSaved} focusService={focusService} compact/>
    <section className="rst-settings-section">
     <p>{local.qr}</p>
     <RestaurantGuestAutoAccept path={path} binding={binding} locale={locale} onFailure={onFailure}/>
    </section>
   </>}
  </>}
  <ReservationControl path={path} binding={binding} locale={locale} onFailure={onFailure} onOpen={onOpen} onSeated={onSeated} canEdit={canEdit} canRead={capabilities.includes('restaurant.reservations') || !!fromCalendar} capabilitiesKnown={capabilitiesKnown} canEditHours={establishment.actions.includes('hours')} fromCalendar={!!fromCalendar}/>
 </div>;
}

function readSetting(value: unknown): ReservationOverview {
 const candidate = value as {setting?: Partial<ReservationOverview>} | null;
 const setting = candidate?.setting;
 if (!setting || typeof setting.enabled !== 'boolean' || typeof setting.available !== 'boolean' ||
     typeof setting.can_configure !== 'boolean' || !Number.isSafeInteger(setting.revision) ||
     !Array.isArray(setting.requirements) || !setting.requirements.every(key => requirements.includes(key))) {
  throw new Error('Invalid reservation settings');
 }
 return setting as ReservationOverview;
}

function ReservationControl({path,binding,locale,onFailure,onOpen,onSeated,canEdit,canRead,capabilitiesKnown,canEditHours,fromCalendar}: Pick<Props,'path'|'binding'|'locale'|'onFailure'|'onOpen'|'onSeated'|'capabilitiesKnown'> & {canEdit:boolean;canRead:boolean;canEditHours:boolean;fromCalendar:boolean}) {
 const c = settingsCopy[locale], local = copy[locale], api = useWorkRequest(binding,onFailure);
 const [saved,setSaved] = useState<ReservationOverview|null>(null);
 const [phase,setPhase] = useState<'loading'|'ready'|'error'>('loading');
 const [expanded,setExpanded] = useState(fromCalendar);
 const [desired,setDesired] = useState<boolean|null>(null);
 const heading = useRef<HTMLHeadingElement>(null), failure = useRef(onFailure);
 const endpoint = `${path}/reservations/setting`;
 useWorkDraft(desired !== null || !!api.pending,workText(locale,'discard'),locale);
 useEffect(() => { failure.current = onFailure; },[onFailure]);
 useEffect(() => { if (fromCalendar) heading.current?.focus(); },[fromCalendar]);
 useEffect(() => {
  if (!canRead) return;
  let active = true;
  void request(`${path}/reservations/workspace?scope=overview`,{},binding).then(value => {
   if (active) { setSaved(readSetting(value)); setPhase('ready'); }
  }).catch(error => {
   if (active) { setPhase('error'); if (error instanceof DashboardApiError && [401,403,404].includes(error.status)) failure.current(error); }
  });
  return () => {active = false;};
 },[path,binding,canRead]);

 async function refresh() {
  setPhase('loading');
  try {
   const value = await api.run<unknown>(`${path}/reservations/workspace?scope=overview`);
   setSaved(readSetting(value));
   setPhase('ready');
   if (api.conflict) { api.reset(); setDesired(null); }
  } catch {setPhase('error');}
 }
 const verified = phase === 'ready' && api.online && !api.conflict;
 const canChange = verified && !!saved?.can_configure && (saved.enabled || saved.requirements.length === 0);
 async function save() {
  if (!saved || desired === null || (!api.pending && !canChange)) return;
  const value = await api.run<ReservationSetting>(endpoint,'PUT',{enabled:desired,expected_revision:saved.revision,operation_key:crypto.randomUUID()});
  if (value) { setDesired(null); await refresh(); }
 }
 function resolution(requirement: Requirement) {
  if (requirement === 'seated' && canEdit) return onSeated;
  if (requirement === 'hours' && canEditHours) return () => onOpen('hours');
  if (requirement === 'publication' || requirement === 'timezone') return () => onOpen('profile');
 }
 const status = !canRead ? local.unavailable : !verified || !saved ? c.unknown
  : saved.available ? c.on : !saved.can_configure ? local.unavailable
  : saved.enabled ? local.unavailable : saved.requirements.length ? c.setup : c.off;

 return <section className="rst-settings-section rst-settings-reservation" aria-labelledby="settings-reservations">
  <h3 id="settings-reservations" ref={heading} tabIndex={fromCalendar ? -1 : undefined}>{c.reservations}</h3>
  <p>{local.manual} {reservationDesignText(locale,'kept')}</p>
  {!canRead ? <p>{capabilitiesKnown ? local.unavailable : c.unknown}</p> : <>
   {phase === 'loading' ? <p role="status">{local.loading}</p> : <p>{c.available} · <strong>{status}</strong></p>}
   {(phase === 'error' || !api.online || api.conflict) && <p role="status">{c.reload}</p>}
   <div className="rst-actions">
    {!fromCalendar && <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{refinementCopy[locale].configure}</button>}
    {fromCalendar && <button type="button" onClick={() => onOpen('reservations')}>{local.back}</button>}
   </div>
   {expanded && <>
    {verified && saved && <p>{c.saved} · {saved.enabled ? c.on : c.off}</p>}
    {verified && !!saved?.requirements.length && <ul aria-label={c.required}>{saved.requirements.map(requirement => {
     const resolve = resolution(requirement), label = reservationDesignText(locale,requirement);
     return <li key={requirement}>{resolve ? <button type="button" onClick={resolve}>{label}</button> : label}</li>;
    })}</ul>}
    <div className="rst-actions">
     <button type="button" disabled={api.busy || !api.online || phase === 'loading' || Boolean(api.pending && !api.conflict)} onClick={() => void refresh()}>{c.refresh}</button>
     <button type="button" disabled={!canChange || api.busy || !!api.pending || desired !== null} onClick={() => setDesired(!saved!.enabled)}>{reservationDesignText(locale,saved?.enabled ? 'pause' : 'resume')}</button>
    </div>
   </>}
   {api.message && <p role="status">{workText(locale,api.message)}</p>}
   {desired !== null && <aside className="rst-settings-review" aria-label={c.draft}>
    <h4>{c.effect}</h4>
    <p>{desired ? c.enableEffect : c.disableEffect}</p>
    <div className="rst-actions">
     <button type="button" disabled={api.busy || !!api.pending} onClick={() => setDesired(null)}>{c.cancel}</button>
     <button type="button" disabled={!api.online || api.busy || api.conflict || (!api.pending && !canChange)} onClick={() => void save()}>{api.pending ? workText(locale,'retry') : c.confirm}</button>
    </div>
   </aside>}
  </>}
 </section>;
}
