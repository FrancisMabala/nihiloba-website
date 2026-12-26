"use client";
import {HorizontalFilterBar} from "./management-ui";
import {ManagementTitle} from "./management-ui";
import './restaurant-mobile-pages.css';
import {refinementCopy} from '../../lib/restaurant-refinement-copy';
import './restaurant-refinements.css';
import {useConfirmation} from "./confirmation-dialog";
import {restaurantSetupCopy} from '@/app/lib/restaurant-setup-copy';
import {restaurantSection,restaurantDestination} from '../../lib/restaurant-workspace-navigation';
import {workspaceCopy} from '../../lib/restaurant-workspace-copy';
import './restaurant-connected-workspace.css';
import {RestaurantFocus,restaurantStart} from "./restaurant-focus";
import {RestaurantBottomNavigation} from "./restaurant-bottom-navigation";
import {SellerWorkspaceNavigation, SellerWorkspaceHeading, type SellerNavigationItem} from "./seller-workspace";
import {BusinessIdentity,businessSwitchLabel} from "./connected-business-workspace";
import { insightsCopy } from '../../lib/restaurant-insights-copy';
import { settingsCopy } from '../../lib/restaurant-settings-copy';
import { managementCopy } from "../../lib/restaurant-management-copy";
import { RestaurantPhoto } from "./restaurant-photo";
import { photoText } from "../../lib/restaurant-photo-copy";
import {restaurantLocationCopy,restaurantZone} from '../../lib/restaurant-location-copy';
import {restaurantProfileEditCopy} from '../../lib/restaurant-profile-edit-copy';
import {restaurantHoursCopy} from '../../lib/restaurant-hours-copy';
import {RestaurantHoursClosures} from './restaurant-hours-closures';

import Link from "next/link";
import {marketplaceEntryCopy} from "@/app/lib/marketplace-entry-copy";
import {restaurantPath} from "@/app/lib/restaurant-i18n";
import { Suspense, useEffect, useRef, useState, useCallback, type FormEvent } from "react";
import { DashboardApiError, request } from "@/app/lib/restaurant-seller-browser";
import type { RestaurantLocale } from "@/app/services/shida/restaurants-client";
import { restaurantText } from "@/app/lib/restaurant-seller-copy";
import { sellerDesignCopy } from "@/app/lib/restaurant-seller-design-copy";
import { basicText } from "@/app/lib/restaurant-basic-copy";
import { localInstant, performRestaurant as perform, pricing, readRestaurant as read, rootPath, type Closure, type Envelope, type Establishment, type Fields, type Hours, type Kind, type Operation, type Page, type Row, type Window } from "@/app/lib/restaurant-seller";
import "./restaurant-seller.css";

import { restaurantReviewCopy } from '@/app/lib/restaurant-review-copy';
import {financeText} from '../../lib/restaurant-finance-design-copy';

import { leaveWork, useWorkDraft, type Configuration } from '@/app/lib/restaurant-work';
import { LocalTime } from './restaurant-local-time';
import { workText } from '@/app/lib/restaurant-work-copy';
import { workflowText } from '@/app/lib/restaurant-workflow-copy';
import { RestaurantToday } from './restaurant-today';
import type { RoutingPage } from './restaurant-item-routing';
import { personalMenuCopy } from '@/app/lib/restaurant-personal-menu-copy';

import {deferredRestaurantPanel,RestaurantPanelRecoveryContext} from './restaurant-deferred-panel';

// Keep the identity, navigation and Today shell available while an inactive
// destination loads. These imports start only when its panel is first rendered.
const RestaurantWeekHours = deferredRestaurantPanel(() => import('./restaurant-week-hours').then(module => ({default: module.RestaurantWeekHours})));
const RestaurantProfileOverview = deferredRestaurantPanel(() => import('./restaurant-profile-overview').then(module => ({default: module.RestaurantProfileOverview})));
const RestaurantSpecialsWorkspace = deferredRestaurantPanel(() => import('./restaurant-specials-workspace').then(module => ({default: module.RestaurantSpecialsWorkspace})));
const RestaurantCreationWizard = deferredRestaurantPanel(() => import('./restaurant-creation-wizard').then(module => ({default: module.RestaurantCreationWizard})));
const RestaurantCounterOptions = deferredRestaurantPanel(() => import('./restaurant-counter-options').then(module => ({default: module.RestaurantCounterOptions})));
const RestaurantInsights = deferredRestaurantPanel(() => import('./restaurant-insights').then(module => ({default: module.RestaurantInsights})));
const RestaurantSettings = deferredRestaurantPanel(() => import('./restaurant-settings').then(module => ({default: module.RestaurantSettings})));
const RestaurantPhotoEditor = deferredRestaurantPanel(() => import('./restaurant-photo-editor').then(module => ({default: module.RestaurantPhotoEditor})));
const PrivateMenuPreview = deferredRestaurantPanel(() => import('./restaurant-projection').then(module => ({default: module.PrivateMenuPreview})));
const RestaurantSharing = deferredRestaurantPanel(() => import('./restaurant-sharing-panel').then(module => ({default: module.RestaurantSharing})));
const RestaurantOrderScreen = deferredRestaurantPanel(() => import('./restaurant-order-screen').then(module => ({default: module.RestaurantOrderScreen})));
const RestaurantReservationCalendarSeller = deferredRestaurantPanel(() => import('./restaurant-reservation-calendar-seller').then(module => ({default: module.RestaurantReservationCalendarSeller})));
const RestaurantSellerReviews = deferredRestaurantPanel(() => import('./restaurant-reviews-panel').then(module => ({default: module.RestaurantSellerReviews})));
const RestaurantService = deferredRestaurantPanel(() => import('./restaurant-service').then(module => ({default: module.RestaurantService})));
const RestaurantPaymentMethods = deferredRestaurantPanel(() => import('./restaurant-money').then(module => ({default: module.RestaurantPaymentMethods})));
const RestaurantInvoices = deferredRestaurantPanel(() => import('./restaurant-invoices').then(module => ({default: module.RestaurantInvoices})));
const RestaurantDaily = deferredRestaurantPanel(() => import('./restaurant-daily').then(module => ({default: module.RestaurantDaily})));
const RestaurantCounter = deferredRestaurantPanel(() => import('./restaurant-counter').then(module => ({default: module.RestaurantCounter})));
const RestaurantInventory = deferredRestaurantPanel(() => import('./restaurant-inventory').then(module => ({default: module.RestaurantInventory})));
const RestaurantMenuBatch = deferredRestaurantPanel(() => import('./restaurant-menu-batch').then(module => ({default: module.RestaurantMenuBatch})));
const RestaurantItemRouting = deferredRestaurantPanel(() => import('./restaurant-item-routing').then(module => ({default: module.RestaurantItemRouting})));
const RestaurantMenuWorkspace = deferredRestaurantPanel(() => import('./restaurant-menu-workspace').then(module => ({default: module.RestaurantMenuWorkspace})));

const profileKeys = ["name", "description", "food_business_type", "city", "commune", "quartier", "public_address", "landmark", "address_visibility", "timezone_name", "opening_information", "service_modes", "logo_url", "logo_secure_url"];
type ProfileSection = 'identity'|'address'|'services';
const profileSectionKeys:Record<ProfileSection,string[]>={identity:['name','food_business_type','description'],address:['country_code','city','commune','quartier','private_avenue','private_number','private_latitude','private_longitude','public_address','landmark','address_visibility'],services:['service_modes']};
const itemKeys = ["name", "description", "image_url", "category_ref", "presentation", "pricing_model", "currency", "sale_unit_label", "unit_price", "allowed_amounts", "minimum_amount", "amount_mode", "amount_step", "visible", "availability", "permanent"];
const weekdays = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const windowIdentity=(windows:Window[]|undefined)=>JSON.stringify([...(windows??[])].sort((a,b)=>a.weekday-b.weekday||a.start.localeCompare(b.start)||a.end.localeCompare(b.end)));
const closureTimes=(closures:Closure[]|undefined)=>JSON.stringify(closures?.map(({starts_at,ends_at})=>{
  const instant=(value:string)=>Number.isFinite(Date.parse(value))?new Date(value).toISOString():value;
  return {starts_at:instant(starts_at),ends_at:instant(ends_at)};
})??[]);
type Editor = { kind: Kind; path: string; method: string; readPath: string; revision: string; operationKey: string; fields: Record<string, string>; initialFields?: Record<string,string>; initialWindows?: Window[]; initialClosures?: Closure[]; section?: ProfileSection; changed: string[]; windows: Window[]; closures: Closure[]; target?: string; operation?: Operation; blocked?: boolean; latest?: { revision: string; value: Fields }; };
function strings(value: Fields, keys: string[]) { return Object.fromEntries(keys.map(key => [key, Array.isArray(value[key]) ? (value[key] as string[]).join("; ") : String(value[key] ?? "")])); }
const options: Record<string, string[]> = { amount_mode: ["configured", "flexible"], food_business_type: ["restaurant", "malewa", "cafe", "fast_food", "catering"], address_visibility: ["broad", "public"], presentation: ["fixed_dish", "component"], pricing_model: ["UNKNOWN", "UNIT_PRICED", "AMOUNT_PRICED"], currency: ["CDF", "USD"], availability: ["available", "sold_out", "temporarily_unavailable"] };
const boolKeys = ["visible", "permanent", "confirm", "confirm_location", "known"];

export function RestaurantWorkspace({ binding, locale }: { binding: string; locale: RestaurantLocale }) {
  const {request:confirmAction,confirmation}=useConfirmation(locale);
  const t = (key: string) => ["amount_mode","amount_step","configured","flexible"].includes(key) ? basicText(locale,key) : restaurantText(locale, key);
  const design = sellerDesignCopy[locale], refinement=refinementCopy[locale];
  const management = managementCopy[locale],wc=workspaceCopy[locale];
  const profileEdit=restaurantProfileEditCopy[locale],locationCopy=restaurantLocationCopy[locale];
  const [counterScope,setCounterScope]=useState<string|null>(null);
  const [intakeFocus,setIntakeFocus]=useState<'pickup'|'delivery'|null>(null);
  const entry = marketplaceEntryCopy[locale], setup = entry.restaurants;
  const menuCopy = personalMenuCopy[locale];
  const [reservationSettingsEntry, setReservationSettingsEntry] = useState(false);
  const [capabilities, setCapabilities] = useState<string[]>([]);
  const [capabilitiesKnown,setCapabilitiesKnown]=useState(false);
  const wt = (key:string) => workText(locale,key);
  const readRestaurant = <T,>(path: string, language: string) => read<T>(path, language, binding);
  const performRestaurant = <T,>(operation: Operation) => perform<T>(operation, binding);
  const root = rootPath();
  const [photoTarget, setPhotoTarget] = useState<{target: "establishment" | "item"; itemRef?: string}>({target:"establishment"});
  const [list, setList] = useState<Page<Establishment> | null>(null), [page, setPage] = useState(1), [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<Establishment | null>(null), [tab, setTab] = useState("today"), [kitchenAvailable,setKitchenAvailable]=useState(false),[posAvailable,setPosAvailable]=useState(false);
  const [rows, setRows] = useState<Row[]>([]), [rowPage, setRowPage] = useState(1), [rowTotal, setRowTotal] = useState(0);
  const [routingPage, setRoutingPage] = useState<RoutingPage | null>(null);
  const [stockBindings] = useState<{menu_item_ref:string;item_ref:string;active:boolean}[]|null>(null), [datedOfferings] = useState<Row[]|null>(null);
  const [hours, setHours] = useState<Hours | null>(null), [preview, setPreview] = useState<Fields | null>(null);
  const [setupState,setSetupState] = useState<{ref:string;menuReady:boolean|null;hoursConfirmed:boolean|null;pickupAddressMissing:boolean|null;pickupPlanned:boolean|null;deliveryPlanned:boolean|null}|null>(null);
  const [setupRefresh,setSetupRefresh] = useState(0);
  const [choices, setChoices] = useState<Row[]>([]), [editor, setEditor] = useState<Editor | null>(null);
  useWorkDraft(Boolean(editor && editor.kind !== 'create' && (!['profile','hours'].includes(editor.kind) || editor.changed.length>0 || editor.operation)), wt('discard'),locale);
  const [busy, setBusy] = useState(false), [message, setMessage] = useState(""), [denied, setDenied] = useState(false);
  const [profileRefreshPending,setProfileRefreshPending]=useState(false);
  const alive = useRef(true), gate = useRef(false);
  const submitLatest = useRef<() => Promise<boolean | undefined>>(async()=>false);
  useEffect(()=>{submitLatest.current=()=>submit(undefined,true);});
  const path = selected ? `${root}/${encodeURIComponent(selected.public_ref)}` : root;
  useEffect(()=>{
    if(!selected||selected.status!=='draft'){return;}
    const ref=selected.public_ref;let current=true;
    const base=`${root}/${encodeURIComponent(ref)}`;
    Promise.allSettled([
      readRestaurant<Configuration>(`${base}/order-configuration`,locale),
      readRestaurant<Envelope<Hours>>(`${base}/hours`,locale),
    ]).then(([config,schedule])=>{if(current)setSetupState({ref,
      menuReady:config.status==='fulfilled'&&config.value.receiving?!config.value.receiving.in_person.reasons.includes('menu'):null,
      pickupAddressMissing:config.status==='fulfilled'&&config.value.receiving?config.value.receiving.pickup.activation_blockers.includes('address'):null,
      pickupPlanned:config.status==='fulfilled'?Boolean(config.value.pickup?.enabled||config.value.pickup?.windows.length||config.value.schedules?.pickup?.weekly_periods.length):null,
      deliveryPlanned:config.status==='fulfilled'?Boolean(config.value.delivery?.enabled||config.value.delivery?.windows.length||config.value.schedules?.delivery?.weekly_periods.length):null,
      hoursConfirmed:schedule.status==='fulfilled'?Boolean(schedule.value.result.schedule&&schedule.value.result.confirmed_at):null,
    });});
    return()=>{current=false;};
  },[selected?.public_ref,selected?.revision,selected?.status,tab,locale,setupRefresh,hours?.confirmed_at]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{if(selected&&['pos','counter'].includes(tab))setCounterScope(path);},[selected,tab,path]);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { if (!editor || editor.kind === 'create' || ['profile','hours'].includes(editor.kind)&&editor.changed.length===0&&!editor.operation) return; const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); }; window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn); }, [editor]);

  function error(caught: unknown, mutation = false) {
    if (!alive.current) return;
    if (caught instanceof DashboardApiError) {
      if ([401, 403, 404].includes(caught.status)) {
        setDenied(true); setList(null); setSelected(null); setRows([]); setHours(null); setPreview(null); setChoices([]); setEditor(null);
        setMessage(caught.status === 401 ? "unauthorized" : "denied"); return;
      }
      if (caught.kind === "conflict") { setEditor(old => old ? { ...old, blocked: true } : null); setMessage("conflict"); return; }
      if (caught.kind === "validation") { setEditor(old => old ? { ...old, operation: undefined } : null); setMessage(caught.detail ?? "validation"); return; }
    }
    setMessage(mutation ? "uncertain" : "unavailable");
  }
  const workFailure = useCallback((caught:unknown) => error(caught), []);
  async function run(work: () => Promise<void|boolean>, mutation = false) {
    if (gate.current) return false;
    gate.current = true; setBusy(true); setMessage("");
    try { return await work() !== false; } catch (caught) { error(caught, mutation); return false; }
    finally { gate.current = false; if (alive.current) setBusy(false); }
  }
  async function loadList(nextPage = page, status = filter, enter = false) {
    const value = await readRestaurant<Page<Establishment>>(`${root}?page=${nextPage}&page_size=20${status ? `&status=${status}` : ""}`, locale);
    if (!Array.isArray(value.items) || !Number.isSafeInteger(value.total) || value.total < value.items.length || !Array.isArray(value.actions)) throw new Error("Invalid restaurant access");
    if (alive.current) { setList(value); setPage(nextPage); setFilter(status); }
    if (enter) {
      const entryParams=new URLSearchParams(window.location.search);
      const createType=entryParams.get('create');
      if(['restaurant','malewa'].includes(createType??'')&&value.actions.includes('create')){await open('create');return;}
      const ref=entryParams.get('establishment');
      if(ref) await select(ref,restaurantDestination(entryParams.get('tab')??entryParams.get('view')??''),!entryParams.has('tab')&&!entryParams.has('view'));
      else if(value.total===1&&value.items.length===1)await select(value.items[0].public_ref,restaurantDestination(entryParams.get('tab')??entryParams.get('view')??''),!entryParams.has('tab')&&!entryParams.has('view'));
    }
  }
  useEffect(() => { void run(() => loadList(1, "", true)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  async function select(ref: string, initialTab = "today", preferHome = true) {
    const value = await readRestaurant<Establishment>(`${root}/${encodeURIComponent(ref)}`, locale);
    const availability = await readRestaurant<{capabilities:{capability:string;available:boolean}[]}>(`${root}/${encodeURIComponent(ref)}/capabilities`, locale).catch(()=>null);
    if(preferHome&&initialTab==='today'&&restaurantStart(`${root}/${encodeURIComponent(ref)}`)==='sell')initialTab=availability?.capabilities.some(entry=>entry.capability==='restaurant.pos'&&entry.available)?'pos':'counter';
    if(['pos','daily','service','paymentMethods'].includes(initialTab)&&!availability?.capabilities.some(entry=>entry.capability==='restaurant.pos'&&entry.available))initialTab='counter';
    const linkedHours=initialTab==='hours'?await readRestaurant<Envelope<Hours>>(`${root}/${encodeURIComponent(ref)}/hours`,locale):null;
    const linkedPreview=initialTab==='preview'?await readRestaurant<Establishment>(`${root}/${encodeURIComponent(ref)}/preview`,locale):null;
    const kitchen = availability?.capabilities.some(entry=>entry.capability==='restaurant.kitchen'&&entry.available) ?? false;
    const menu = ["items","categories"].includes(initialTab) ? await readRestaurant<Envelope<Page<Row>>>(`${root}/${encodeURIComponent(ref)}/menu/${initialTab}?page=1&page_size=20`, locale) : null;
    const routes = initialTab === "items" ? await request(`${root}/${encodeURIComponent(ref)}/preparation-routing?page=1`, {}, binding).then(value => value as RoutingPage).catch(() => null) : null;
    if (alive.current) { setSelected(value); setProfileRefreshPending(false); setCapabilitiesKnown(Boolean(availability)); setCapabilities(availability?.capabilities.filter(entry=>entry.available).map(entry=>entry.capability) ?? []); setKitchenAvailable(kitchen);setPosAvailable(availability?.capabilities.some(entry=>entry.capability==='restaurant.pos'&&entry.available)??false); setTab(initialTab); setRows(menu?.result.items ?? []); setRoutingPage(routes); setRowTotal(menu?.result.total ?? 0); setHours(linkedHours?.result??null); setPreview(linkedPreview?.preview??null); }
  }
  async function refreshCapabilities() {
    const value=await readRestaurant<{capabilities:{capability:string;available:boolean}[]}>(`${path}/capabilities`,locale);
    const enabled=value.capabilities.filter(entry=>entry.available).map(entry=>entry.capability);
    setCapabilities(enabled);setCapabilitiesKnown(true);
    setPosAvailable(enabled.includes('restaurant.pos'));setKitchenAvailable(enabled.includes('restaurant.kitchen'));
    return enabled;
  }
  async function loadTab(next: string, nextPage = 1, leavingEditor = false) {
    // A confirmed location save may have changed the time zone. Do not mount
    // schedule-dependent panels against the previous profile until it reloads.
    if(profileRefreshPending)return false;
    next=restaurantDestination(next);
    if((next!==tab || next==='settings' || ['profile','hours'].includes(editor?.kind??'')) && !leavingEditor && !(await leaveWork(path)))return false;
    setReservationSettingsEntry(false); if(next!=='intake')setIntakeFocus(null);
    if(editor&&!leavingEditor)setEditor(null);
    if(next==='pos'||next==='service'||next==='paymentMethods'||next==='daily'){const allowed=(await refreshCapabilities()).includes('restaurant.pos');setTab(next==='service'?next:allowed?next:'counter');return true;}
    if (next === "settings") { setTab(next); return true; }
    if (next === "profile") { await select(selected!.public_ref, "profile"); return true; }
    if (["offerings","today","orders","reservations","counter","inventory","intake","activity","batch","reviews","photos","recovery"].includes(next)) { setTab(next); return true; }
    if (next === 'kitchen' || next === 'routing') {setTab('orders');return true;}
    if (next === "sharing") { setTab(next); return true; }
    if (next === "preview") { const value = await readRestaurant<Establishment>(`${path}/preview`, locale); if (alive.current) { setPreview(value.preview ?? {}); setTab(next); } return true; }
    if (next === "hours") { const value = await readRestaurant<Envelope<Hours>>(`${path}/hours`, locale); if (alive.current) { setHours(value.result); setTab(next); } return true; }
    if (next === 'items') { setTab(next); return true; }
    const value = await readRestaurant<Envelope<Page<Row>>>(`${path}/menu/${next}?page=${nextPage}&page_size=20`, locale);
    if (alive.current) { setRows(value.result.items); setRoutingPage(null); setRowTotal(value.result.total); setRowPage(nextPage); setTab(next); }
    return true;
  }
  async function openIntakeSection(kind:'pickup'|'delivery') {
    if(await run(()=>loadTab('intake')))setIntakeFocus(kind);
  }
  useEffect(()=>{if(!selected||busy)return;const url=new URL(window.location.href);url.searchParams.set('establishment',selected.public_ref);url.searchParams.set('tab',tab);window.history.replaceState(null,'',url);},[selected,tab,busy]);
  async function allChoices(kind: string) {
    const result: Row[] = []; let next = 1;
    for (;;) {
      const data = await readRestaurant<Envelope<Page<Row>>>(`${path}/menu/${kind}?page=${next}&page_size=50`, locale);
      result.push(...data.result.items); if (result.length >= data.result.total || !data.result.items.length) return result; next++;
    }
  }
  async function open(kind: Kind, row?: Row, section:ProfileSection='identity') {
    let values: Fields = {}, revision = "", readPath = path, editPath = path, method = "PATCH";
    let currentCurrency = selected?.menu_currency;
    let windows: Window[] = [], closures: Closure[] = [];
    if (kind === "create") { editPath = root; readPath = root; method = "POST"; values = { name: "", food_business_type: new URLSearchParams(window.location.search).get("create")==="malewa"?"malewa":"restaurant" }; }
    else if (kind === "profile" || kind === "publish" || kind === "unpublish") {
      if(kind==='profile'&&section==='address'){
        readPath=`${path}/location`;editPath=readPath;
        const current=await readRestaurant<Fields&{revision:string}>(readPath,locale);revision=current.revision;values=current;
      }else{
        const current = await readRestaurant<Establishment>(path, locale); revision = current.revision; values = current.profile;
        if (kind !== "profile") { editPath = `${path}/lifecycle/${kind}`; method = "POST"; }
        if (alive.current) setSelected(current);
      }
    } else {
      if (kind === "items" || kind === "offerings") { const data = await allChoices(kind === "items" ? "categories" : "items"); if (alive.current) setChoices(data); }
      const base = kind === "hours" ? `${path}/hours` : `${path}/menu/${kind === "copy" ? "offerings" : kind}`;
      readPath = row ? `${base}/${encodeURIComponent(row.public_ref)}` : kind === "hours" ? base : path;
      if (row || kind === "hours") {
        const current = await readRestaurant<Envelope<Fields>>(readPath, locale); values = current.result; revision = current.revision; currentCurrency = current.currency;
      } else { const current = await readRestaurant<Establishment>(path, locale); revision = current.revision; currentCurrency = current.menu_currency; if (alive.current) setSelected(current); }
      editPath = kind === "copy" || !row ? base : readPath;
      method = kind === "hours" ? "PUT" : row && kind !== "copy" ? "PATCH" : "POST";
      if (kind === "hours") { const current = values as Hours; windows = current.schedule?.windows ?? []; closures = current.exceptional_closures ?? []; values = { known: current.schedule !== null }; }
    }
    let f = strings(values, kind === "profile" ? section==='address'?[...profileSectionKeys.address,'timezone_name']:profileSectionKeys[section] : kind === "items" ? itemKeys : ["name", "visible", "availability", "starts_at", "ends_at", "item_ref", "food_business_type", "known"]);
    if (kind === "items") f = { ...f, category_ref: (values.category as Row | undefined)?.public_ref ?? "", presentation: String(values.presentation ?? "fixed_dish"), pricing_model: String(values.pricing_model ?? "UNKNOWN"), amount_mode: String(values.amount_mode ?? "configured"), currency: String(values.currency ?? currentCurrency ?? "CDF"), visible: String(values.visible ?? true), permanent: String(values.permanent ?? true), availability: String(values.availability ?? (row ? "available" : "temporarily_unavailable")) };
    if (kind === "categories") f.visible = String(values.visible ?? true);
    if (kind === "offerings" || kind === "copy") f = { ...f, item_ref: (values.item as Row | undefined)?.public_ref ?? "", starts_at: kind === "copy" ? "" : localInstant(values.starts_at, selected?.profile.timezone_name ?? null), ends_at: kind === "copy" ? "" : localInstant(values.ends_at, selected?.profile.timezone_name ?? null), visible: String(values.visible ?? true), availability: String(values.availability ?? "available") };
    if (alive.current) setEditor({ kind, path: editPath, method, readPath, revision, operationKey: crypto.randomUUID(), fields: f, initialFields:['profile','hours'].includes(kind)?{...f}:undefined, initialWindows:kind==='hours'?structuredClone(windows):undefined, initialClosures:kind==='hours'?structuredClone(closures):undefined, section:kind==='profile'?section:undefined, changed: [], windows: structuredClone(windows), closures: structuredClone(closures), target: row?.public_ref });
  }
  function change(key: string, value: string) { setEditor(old => {
    if(!old)return null;
    const fields={...old.fields,[key]:value};
    if(old.kind==='profile'&&old.section==='address'&&['country_code','city','commune','quartier','public_address','landmark','address_visibility'].includes(key)){
      fields.confirm_location='false';
      // An address retained behind broad visibility must never be published by
      // merely switching the visibility radio. Require a deliberate new entry.
      if(key==='address_visibility'&&value==='public'&&old.fields.address_visibility!=='public'){
        fields.public_address='';fields.landmark='';
      }
    }
    const changed=['profile','hours'].includes(old.kind)&&old.initialFields?Object.keys(fields).filter(field=>field==='confirm_location'?fields[field]==='true':fields[field]!==old.initialFields?.[field]).concat(old.kind==='hours'?old.changed.filter(field=>field==='windows'||field==='closures'):[]):[...new Set([...old.changed,key])];
    return {...old,fields,changed,operation:undefined};
  }); }
  async function itemDestination(next: 'inventory'|'offerings'|'photos') {
    if (!editor?.target || !(await leaveWork())) return;
    if (next === 'photos') setPhotoTarget({target:'item',itemRef:editor.target});
    setEditor(null);
    void run(()=>loadTab(next,1,true));
  }
  function changeHours(value: { windows?: Window[]; closures?: Closure[] }) {
    setEditor(old => {
      if(!old)return null;
      const windows=value.windows??old.windows,closures=value.closures??old.closures;
      const changed=old.changed.filter(key=>key!=='windows'&&key!=='closures');
      if(windowIdentity(windows)!==windowIdentity(old.initialWindows))changed.push('windows');
      if(closureTimes(closures)!==closureTimes(old.initialClosures))changed.push('closures');
      return {...old,windows,closures,changed};
    });
  }
  function payload(e: Editor): Fields {
    const f = e.fields, fields: Fields = {};
    if (e.kind === "create") return { name: f.name.trim(), food_business_type: f.food_business_type, ...Object.fromEntries(["city", "commune", "quartier"].filter(k => f[k]).map(k => [k, f[k]])) };
    if (e.kind === "publish" || e.kind === "unpublish") return {};
    if (e.kind === "hours") return { confirm: true, ...(e.changed.some(key => ["known", "windows"].includes(key)) ? { windows: f.known === "true" ? e.windows : null } : {}), ...(e.changed.includes("closures") ? { closures: e.closures } : {}) };
    if (e.kind === "copy") return { copy_from: e.target, starts_at: f.starts_at, ends_at: f.ends_at };
    const keys = e.kind === "profile" ? e.changed.filter(key=>key!=='confirm_location') : e.method === "POST" ? e.kind === "categories" ? ["name", "visible"] : e.kind === "items" ? itemKeys : ["item_ref", "starts_at", "ends_at", "visible", "availability", "confirm"] : e.changed;
    for (const key of keys) {
      if (boolKeys.includes(key)) fields[key] = f[key] === "true";
      else if(key==='private_latitude'||key==='private_longitude')fields[key]=f[key]===''?null:Number(f[key]);
      else if (key !== "known") fields[key] = f[key] === "" ? null : f[key];
    }
    if(e.kind==='profile'&&e.section==='address'){
      const locationChanged=e.changed.some(key=>['country_code','city','commune','quartier','public_address','landmark','address_visibility'].includes(key));
      const disclosureChanged=e.changed.some(key=>['public_address','landmark','address_visibility'].includes(key))||locationChanged&&f.address_visibility==='public';
      if(disclosureChanged){if(f.confirm_location!=='true')throw new Error('location_confirmation');fields.confirm_location=true;}
      if(e.changed.some(key=>['private_latitude','private_longitude'].includes(key))){
        if((f.private_latitude==='')!==(f.private_longitude==='')||[f.private_latitude,f.private_longitude].some(value=>value!==''&&!Number.isFinite(Number(value))))throw new Error('invalid_coordinates');
        fields.private_latitude=f.private_latitude===''?null:Number(f.private_latitude);
        fields.private_longitude=f.private_longitude===''?null:Number(f.private_longitude);
      }
    }
    // The domain requires both local boundaries whenever either is changed.
    if (e.kind === "offerings" && e.changed.some(key => ["starts_at", "ends_at"].includes(key))) {
      fields.starts_at = f.starts_at; fields.ends_at = f.ends_at;
    }
    if (e.kind === "items" && (e.method === "POST" || e.changed.some(key => ["pricing_model", "currency", "sale_unit_label", "unit_price", "allowed_amounts", "minimum_amount", "amount_mode", "amount_step"].includes(key)))) {
      const normalized = pricing(f);
      // A model change deliberately replaces its pricing tuple. An individual
      // amount edit must not round-trip unrelated (possibly redacted) fields.
      if (e.method === "POST" || (e.changed.includes("pricing_model") || e.changed.includes("amount_mode"))) Object.assign(fields, normalized);
      else for (const key of e.changed) if (key in normalized) fields[key] = normalized[key];
    }
    return fields;
  }
  async function submit(event?: FormEvent, confirmed=false) {
    event?.preventDefault(); if (gate.current || !editor || editor.blocked) return;
    if (!navigator.onLine) { setMessage("unavailable"); return; }
    if (!confirmed && !editor.operation && (['hours','publish','unpublish'].includes(editor.kind) || editor.kind==='profile' && editor.changed.some(key=>['service_modes','timezone_name'].includes(key)))) {
      const c=settingsCopy[locale];
      confirmAction({title:c.confirm,description:`${c.hoursHelp} ${c.reservationHelp} ${c.preserved}`,confirmLabel:c.confirm,cancelLabel:c.cancel,severity:"warning",onConfirm:async()=>{if(!await submitLatest.current())throw new Error("save_failed");}}); return;
    }
    const original = editor;
    let operation = editor.operation;
    if (!operation) {
      try {
        const fields = payload(editor);
        if (!Object.keys(fields).length && !["publish", "unpublish"].includes(editor.kind)) { setMessage("validation"); return; }
        const body = editor.kind === "create" ? { ...fields, operation_key: editor.operationKey } : ["publish", "unpublish"].includes(editor.kind) ? { expected_updated_at: editor.revision } : { expected_updated_at: editor.revision, fields, ...(editor.kind === "profile" ? {} : { operation_key: editor.operationKey }) };
        operation = Object.freeze({ path: `${editor.path}?language=${locale}`, method: editor.method, body: JSON.stringify(body) });
      } catch(caught) { setMessage(caught instanceof Error&&caught.message==='invalid_coordinates'?'invalid_coordinates':caught instanceof Error&&caught.message==='location_confirmation'?'restaurant_location_confirmation_required':"restaurant_menu_invalid"); return; }
      setEditor(old => old ? { ...old, operation } : null);
    }
    const pending = operation;
    return await run(async () => {
      const result = await performRestaurant<Establishment | Envelope<Row>>(pending);
      if (!alive.current) return;
      setEditor(null); setMessage("saved");
      // A committed write remains saved even if a subsequent refresh fails.
      try {
        if (original.kind === "create") { await select((result as Establishment).public_ref); await loadList(); }
        else if(original.kind==='profile'&&original.section==='address'){setSelected(await readRestaurant<Establishment>(path,locale));setProfileRefreshPending(false);}
        else if (["profile", "publish", "unpublish"].includes(original.kind)) setSelected(result as Establishment);
        else if (original.kind === 'items' && !original.target) { await loadTab('items'); await open('items', (result as Envelope<Row>).result); }
        else { await loadTab(original.kind === "copy" ? "offerings" : original.kind); }
      } catch (caught) {
        if(original.kind==='profile'&&original.section==='address'&&!(caught instanceof DashboardApiError&&[401,403,404].includes(caught.status))){setProfileRefreshPending(true);setMessage('saved');}
        else error(caught);
      }
    }, true);
  }
  async function refreshSavedProfile() {
    await run(async()=>{
      try {setSelected(await readRestaurant<Establishment>(path,locale));setProfileRefreshPending(false);setMessage('saved');}
      catch(caught){if(caught instanceof DashboardApiError&&[401,403,404].includes(caught.status)){setProfileRefreshPending(false);error(caught);}else setMessage('saved');}
    });
  }
  async function reloadCurrent() {
    if (!editor) return;
    const e = editor;
    if (e.kind === "create") { await loadList(); if (alive.current) setEditor(old => old ? { ...old, blocked: true, latest: undefined } : null); return; }
    const current = await readRestaurant<Establishment | Envelope<Fields>>(e.readPath, locale);
    if (!alive.current) return;
    const value = "result" in current ? current.result : 'profile' in current ? current.profile : current;
    setEditor(old => old ? { ...old, blocked: true, latest: { revision: current.revision, value } } : null);
    setMessage("conflict");
  }
  function reconcile(confirmed=false) {
    if(editor?.kind==='hours'&&editor.latest&&!confirmed){
      const current=editor.latest.value as Hours;
      const concurrentSchedule=(String(current.schedule!==null)!==editor.initialFields?.known||windowIdentity(current.schedule?.windows)!==windowIdentity(editor.initialWindows))&&editor.changed.some(key=>['known','windows'].includes(key));
      const concurrentClosures=closureTimes(current.exceptional_closures)!==closureTimes(editor.initialClosures)&&editor.changed.includes('closures');
      if(concurrentSchedule||concurrentClosures){
        const copy=restaurantHoursCopy[locale];
        confirmAction({title:copy.conflictTitle,description:copy.conflictDescription,confirmLabel:copy.conflictConfirm,cancelLabel:refinement.cancel,severity:'warning',onConfirm:()=>reconcile(true)});
        return;
      }
    }
    setEditor(old => {
      if (!old?.latest) return old;
      const value = old.latest.value;
      const fresh: Fields = { ...value };
      if (value.category) fresh.category_ref = (value.category as Row).public_ref;
      if (old.kind === "offerings") {
        fresh.starts_at = localInstant(value.starts_at, selected?.profile.timezone_name ?? null);
        fresh.ends_at = localInstant(value.ends_at, selected?.profile.timezone_name ?? null);
      }
      const tuple = (old.changed.includes("pricing_model") || old.changed.includes("amount_mode")) ? ["currency", "unit_price", "sale_unit_label", "allowed_amounts", "minimum_amount", "amount_mode", "amount_step"] : [];
      const unchanged = Object.keys(old.fields).filter(key => key in fresh && !old.changed.includes(key) && !tuple.includes(key));
      const fields = { ...old.fields, ...strings(fresh, unchanged) };
      if (old.kind === 'profile' && old.section === 'address' && old.changed.some(key => ['private_latitude','private_longitude'].includes(key))) {
        // A map point is one value: never combine the seller's latitude with
        // a concurrently changed longitude (or the reverse).
        fields.private_latitude = old.fields.private_latitude;
        fields.private_longitude = old.fields.private_longitude;
      }
      let windows = old.windows, closures = old.closures;
      if (old.kind === "hours") {
        const current = value as Hours;
        if (!old.changed.some(key=>['known','windows'].includes(key))) {
          fields.known = String(current.schedule !== null);
          windows = current.schedule?.windows ?? [];
        }
        if (!old.changed.includes("closures")) closures = current.exceptional_closures;
        fields.confirm = "false";
      }
      if (old.kind === 'profile' && old.initialFields) {
        // A conflict invalidates the consent given for the earlier public
        // address. Keep the entered values, but compare them with the new
        // revision and require the seller to confirm disclosure again.
        const initialFields = strings(fresh, Object.keys(old.initialFields));
        fields.confirm_location = 'false';
        const changed = Object.keys(fields).filter(key => key !== 'confirm_location' && fields[key] !== initialFields[key]);
        return { ...old, fields, initialFields, changed, windows, closures, revision: old.latest.revision, operationKey: crypto.randomUUID(), operation: undefined, blocked: false, latest: undefined };
      }
      if (old.kind === 'hours') {
        const current = value as Hours;
        const initialFields = {...old.initialFields, known:String(current.schedule !== null)};
        const initialWindows = structuredClone(current.schedule?.windows ?? []);
        const initialClosures = structuredClone(current.exceptional_closures);
        const changed = [
          ...(fields.known !== initialFields.known ? ['known'] : []),
          ...(windowIdentity(windows) !== windowIdentity(initialWindows) ? ['windows'] : []),
          ...(closureTimes(closures) !== closureTimes(initialClosures) ? ['closures'] : []),
        ];
        return {...old,fields,initialFields,initialWindows,initialClosures,changed,windows,closures,revision:old.latest.revision,operationKey:crypto.randomUUID(),operation:undefined,blocked:false,latest:undefined};
      }
      return { ...old, fields, windows, closures, revision: old.latest.revision, operationKey: crypto.randomUUID(), operation: undefined, blocked: false, latest: undefined };
    });
    setMessage("unsaved");
  }
  function display(value: unknown, key?: string): string {
    if (value == null || value === "") return "—";
    if (typeof value === "boolean") return t(value ? "yes" : "no");
    if (Array.isArray(value)) return value.map(item => display(item)).join("; ");
    if (typeof value === "object") return Object.entries(value as Fields).filter(([key]) => !["public_ref", "updated_at", "establishment_ref", "public_detail_url", "confirmed_at"].includes(key)).map(([key, val]) => `${t(key)}: ${display(val, key)}`).join(" · ");
    if (key === "weekday" && typeof value === "number") return t(weekdays[value]);
    return key && ["amount_mode", "status", "state", "availability", "pricing_model", "presentation", "food_business_type", "address_visibility", "opening_status"].includes(key) ? t(String(value)) : String(value);
  }
  function details(value: Fields, keys: string[]) { return <dl className="rst-details">{keys.filter(key => key in value).map(key => <div key={key}><dt>{t(key)}</dt><dd>{display(value[key], key)}</dd></div>)}</dl>; }
  function input(key: string, required = false) {
    if (!editor) return null;
    const value = editor.fields[key] ?? "";
    if (key === 'service_modes') {
      const modes=value.split(',').map(mode=>mode.trim()).filter(Boolean);
      return <fieldset key={key}><legend>{t(key)}</legend><p>{settingsCopy[locale].profileHelp}</p><label><input type="checkbox" autoFocus={editor.section==='services'} checked={modes.some(mode=>mode.toLowerCase()==='eat_there')} onChange={event=>change(key,[...modes.filter(mode=>mode.toLowerCase()!=='eat_there'),...(event.target.checked?['eat_there']:[])].join(','))}/>{settingsCopy[locale].seated}</label><p>{settingsCopy[locale].intakeHelp}</p></fieldset>;
    }
    const choicesForKey = key === "category_ref" || key === "item_ref" ? choices : undefined;
    return <label key={key}>{(key === "minimum_amount" && editor.fields.amount_mode === "flexible" ? basicText(locale,"minimumRequired") : ["amount_mode","amount_step"].includes(key)?basicText(locale,key):t(key))}{boolKeys.includes(key) ? <input type="checkbox" checked={value === "true"} required={required} onChange={event => change(key, String(event.target.checked))} /> : choicesForKey ? <select required={required} value={value} onChange={event => change(key, event.target.value)}><option value="">—</option>{choicesForKey.map(row => <option key={row.public_ref} value={row.public_ref}>{row.name}</option>)}</select> : key === 'timezone_name' ? <select required={required} value={value} onChange={event=>change(key,event.target.value)}><option value="">&mdash;</option>{[...new Set([value,...Intl.supportedValuesOf('timeZone')])].filter(Boolean).map(zone=><option key={zone} value={zone}>{zone.split('/').slice(1).join(' / ').replaceAll('_',' ')} ({zone.split('/')[0]})</option>)}</select> : options[key] ? <select required={required} value={value} onChange={event => change(key, event.target.value)}><option value="">—</option>{options[key].map(option => <option key={option} value={option}>{(["configured","flexible"].includes(option)?basicText(locale,option):t(option))}</option>)}</select> : ["description", "opening_information", "service_modes"].includes(key) ? <textarea required={required} maxLength={4000} value={value} onChange={event => change(key, event.target.value)} /> : ["starts_at", "ends_at"].includes(key) ? <LocalTime value={value} timezone={selected?.profile.timezone_name ?? null} locale={locale} required={required} onChange={v=>change(key,v)}/> : <input required={required} name={key} type={key.includes("url") ? "url" : "text"} inputMode={["unit_price", "minimum_amount"].includes(key) ? "decimal" : "text"} maxLength={key === "name" ? 200 : 2000} value={value} onChange={event => change(key, event.target.value)} />}</label>;
  }
  const button = (label: string, action: () => void, disabled = false) => <button type="button" className="button button-secondary" disabled={busy || disabled} onClick={action}>{t(label)}</button>;
  if (denied) return <section className="rst container section"><p role="alert">{t(message)}</p><Link href={`${locale === "en" ? "" : `/${locale}`}/shida/seller/restaurants`}>{t("review")}</Link></section>;
  if (!list && !selected) return <section className="rst container section"><p role={message ? "alert" : "status"}>{t(message || "loading")}</p>{message && <button disabled={busy} onClick={()=>void run(()=>loadList(1,"",true))}>{t("reload")}</button>}</section>;
  if (editor?.kind === 'create') return <RestaurantPanelRecoveryContext.Provider value={{locale,scope:`${binding}:create`,onBack:async()=>{if(await leaveWork()){setEditor(null);setMessage('');}}}}><Suspense fallback={<p className="rst-panel-loading" role="status">{t('loading')}</p>}><RestaurantCreationWizard key={`${binding}:${editor.operationKey}`} binding={binding} locale={locale} operationKey={editor.operationKey} onClose={()=>{setEditor(null);setMessage('');}} onCreated={async ref=>{await select(ref,'profile');await loadList(1,'');setEditor(null);setMessage('saved');}}/></Suspense></RestaurantPanelRecoveryContext.Provider>;
  if (list?.total === 0 && !filter && !selected) return <section className="rst container section rst-seller-setup seller-setup">
    <ManagementTitle>{setup.title}</ManagementTitle><p>{setup.note}</p><p>{entry.separate}</p>
    {(busy || message) && <p role={message && message !== "saved" ? "alert" : "status"}>{t(busy ? "loading" : message)}</p>}
    {list.actions?.includes("create") ? <button className="button button-primary" disabled={busy} onClick={()=>void open("create")}>{setup.create}</button> : <p role="alert">{t("denied")}</p>}
    <p><Link href={restaurantPath(locale)} onClick={async event=>{event.preventDefault();const href=event.currentTarget.href;if(await leaveWork())window.location.assign(href);}}>{entry.browse}</Link></p>
  </section>;
  const groups: {label:string; entries:[string,string][]}[] = [
    {label:management.work,entries:[["today",management.work],["orders",wt("orders")]]},
    {label:management.selling,entries:[[posAvailable ? "pos" : "counter",management.selling]]},
    {label:management.stock,entries:capabilities.includes('restaurant.inventory') ? [["inventory",management.stock]] : []},
    {label:workflowText(locale,'finances'),entries:[...(posAvailable ? [["daily",workflowText(locale,'finances')] as [string,string]] : []),["recovery",financeText(locale,'invoices')]]},
    {label:insightsCopy[locale].title,entries:[["activity",insightsCopy[locale].title]]},
    {label:management.reservations,entries:[["reservations",management.reservations]]},
    {label:management.menu,entries:selected?.actions.includes('menu') ? [["items",design.menu],["offerings",design.daily]] : []},
    {label:management.settings,entries:[["settings",management.settings],["profile",design.profile],...(selected?.actions.includes('hours') ? [["hours",design.hours] as [string,string]] : []),["intake",wt("intake")],["reviews",restaurantReviewCopy[locale].reviews],["sharing",design.sharing]]},
  ];
  const icons:Record<string,SellerNavigationItem["icon"]>={today:"overview",orders:"work",pos:"finance",counter:"finance",inventory:"stock",daily:"finance",recovery:"finance",activity:"reports",reservations:"calendar",items:"catalog",offerings:"calendar",settings:"settings",profile:"profile",hours:"calendar",intake:"settings",reviews:"work",sharing:"document"};
  const allNavigation=groups.flatMap(group=>group.entries.map(([key,label])=>({key,label,icon:icons[key]})));
  const hoursToday=hours?.timezone_name?new Intl.DateTimeFormat('en-US',{timeZone:hours.timezone_name,weekday:'long'}).format(new Date(hours.evaluated_at??Date.now())).toLowerCase():null;
  const hoursZone=hours?.timezone_name?refinement.zoneAt.replace('{city}',hours.timezone_name.split('/').at(-1)!.replaceAll('_',' ')):refinement.zone;
  const hoursLocalTime=hours?.timezone_name&&hours.evaluated_at?new Intl.DateTimeFormat(locale,{timeZone:hours.timezone_name,hour:'2-digit',minute:'2-digit'}).format(new Date(hours.evaluated_at)):null;
  const section=restaurantSection(tab),sell=posAvailable?'pos':'counter';
  const navigation=['today',sell,'orders','items','inventory','reservations',posAvailable?'daily':'recovery','activity','reviews','profile'].flatMap(key=>{const item=allNavigation.find(i=>i.key===key);return item?[{...item,label:key==='profile'?wc.establishment:item.label,active:restaurantSection(key)===section}]:[];});
  const localItems=section==='items'?[['items',wc.allDishes],['offerings',design.daily]]:section==='profile'?[
    ['profile',wc.profile],...(selected?.actions.includes('hours')?[['hours',wc.hours]]:[]),['settings',wc.configuration],...(posAvailable?[['paymentMethods',settingsCopy[locale].payments]]:[]),['sharing',wc.sharing]]:section==='daily'&&posAvailable&&tab==='recovery'?[['daily',workflowText(locale,'finances')],['recovery',financeText(locale,'invoices')]]:[];
  const localCurrent=tab==='intake'?'settings':tab==='photos'||tab==='preview'?'profile':tab;
  const identity=selected&&<BusinessIdentity name={selected.profile.name||t('restaurants')} photo={selected.profile.establishment_photo_url} switchLabel={businessSwitchLabel(locale,"restaurant")} switchControl={list&&list.total>1?<button type="button" aria-label={businessSwitchLabel(locale,"restaurant")} disabled={busy} onClick={async()=>{if(!await leaveWork())return;setCounterScope(null);setSelected(null);setPreview(null);void run(()=>loadList(1,''));}}/>:undefined}/>;
  return <RestaurantPanelRecoveryContext.Provider value={{locale,scope:`${binding}:${path}`,backLabel:management.work,onBack:()=>void run(()=>loadTab('today'))}}><section className="rst container rst-management seller-workspace shida-responsive" aria-label={t("restaurants")}>{confirmation}
    <div className={selected ? 'rst-management-layout seller-layout' : ''}>
    {selected&&<aside className="rst-management-sidebar seller-sidebar">{identity}<SellerWorkspaceNavigation id="restaurant-navigation" className="rst-management-nav" label={t('restaurants')} items={navigation} current={tab} disabled={busy||profileRefreshPending} onNavigate={key=>void run(()=>loadTab(key))}/></aside>}
    <div className="rst-management-content seller-content" data-restaurant-tab={tab}>
    {selected&&<div className="management-restaurant-context"><div className="management-restaurant-identity">{identity}</div><RestaurantFocus key={path} path={path} tab={tab} locale={locale} name={selected.profile.name??t("restaurants")}/></div>}
    {selected?.status==='draft'&&!editor&&(()=>{const copy=restaurantSetupCopy[locale];const missing=selected.missing_publication_fields;const profileReady=missing.length===0;const modes=selected.profile.service_modes?.split(',').map(mode=>mode.trim())??[];const snapshot=setupState?.ref===selected.public_ref?setupState:null;const orderingPlanned=Boolean(snapshot?.pickupPlanned||snapshot?.deliveryPlanned);const steps=[
      {label:copy.created,status:copy.done,tab:'profile'},
      {label:copy.profile,status:profileReady?copy.done:copy.todo,tab:'profile'},
      {label:copy.dishes,status:snapshot?.menuReady==null?copy.unknown:snapshot.menuReady?copy.done:orderingPlanned?copy.todo:copy.optional,tab:'items'},
      {label:copy.hours,status:snapshot?.hoursConfirmed==null?copy.unknown:snapshot.hoursConfirmed?copy.done:copy.optional,tab:'hours'},
      {label:copy.modes,status:modes.includes('eat_there')||orderingPlanned?copy.done:snapshot?copy.optional:copy.unknown,tab:'settings'},
      ...(snapshot?.pickupPlanned?[{label:copy.pickup,status:snapshot.pickupAddressMissing==null?copy.unknown:snapshot.pickupAddressMissing?copy.todo:copy.unknown,tab:snapshot.pickupAddressMissing?'profile':'intake'}]:[]),
      ...(posAvailable?[{label:copy.payments,status:copy.optional,tab:'paymentMethods'}]:[]),
      {label:copy.publish,status:profileReady?copy.unknown:copy.todo,tab:'profile'},
    ];const next=steps.find(item=>item.status===copy.todo)??steps.find(item=>item.status===copy.unknown)??steps[steps.length-1];const summary=`${steps.filter(item=>item.status===copy.done).length}/${steps.length} ${copy.progress}`;
      return tab==='today'?<section className="rst-card rst-setup-checklist"><div className="rst-setup-heading"><h2>{copy.title}</h2><span>{summary}</span></div><p>{copy.draft}</p>{missing.length>0?<p>{copy.missing} {missing.map(t).join(', ')}</p>:<p>{copy.ready}</p>}<ol>{steps.map(item=><li key={item.label}><span>{item.status} · {item.label}</span></li>)}</ol><button type="button" className="button button-primary" disabled={busy} onClick={()=>void run(()=>loadTab(next.tab))}>{copy.continue} · {next.label}</button></section>:<div className="rst-setup-compact"><span>{copy.title} · {summary}</span><button type="button" disabled={busy} onClick={()=>void run(()=>loadTab('today'))}>{copy.open}</button></div>;})()}
    {selected&&(!editor||['profile','hours'].includes(editor.kind))&&<RestaurantBottomNavigation locale={locale} tab={tab} sell={posAvailable?"pos":"counter"} disabled={busy||profileRefreshPending} identity={identity} items={navigation} onOpen={async key=>{if(editor&&['profile','hours'].includes(editor.kind))return run(()=>loadTab(key));if(!await leaveWork(path))return false;return run(()=>loadTab(key,1,true));}}/>}
    {!selected && <SellerWorkspaceHeading eyebrow={management.workspace} title={management.choose}/>}
    {selected&&!editor&&localItems.length>0&&<ManagementTitle data-heading-visibility={section==="items"?"accessible":"visible"} tabIndex={-1} className={`rst-section-heading${section==='items'?' rst-menu-page-heading':''}`}>{section==='items'?wc.menu:section==='profile'?wc.establishment:workflowText(locale,'finances')}</ManagementTitle>}
    {selected&&!editor&&localItems.length>0&&<HorizontalFilterBar mode="navigation" label={section==='items'?wc.menu:section==='profile'?wc.establishment:workflowText(locale,'finances')} value={localCurrent} items={localItems.map(([key,label])=>({key,label,disabled:busy}))} onChange={key=>void run(()=>loadTab(key))}/>}
    {selected&&!editor&&section==='profile'&&!capabilitiesKnown&&<div className="rst-actions"><p role="status">{settingsCopy[locale].reload}</p><button type="button" disabled={busy} onClick={()=>void run(async()=>{await refreshCapabilities();})}>{settingsCopy[locale].refresh}</button></div>}
    <p role={message && message !== "saved" && message !== "unsaved" ? "alert" : "status"} aria-live="polite">{busy ? t(editor?.operation ? "saving" : "loading") : profileRefreshPending ? t("saved") : message ? editor?.section==='address'&&message==='restaurant_hours_timezone_conflict'?profileEdit.zoneConflict:editor?.section==='address'&&['restaurant_invalid_location','invalid_coordinates'].includes(message)?profileEdit.invalidLocation:t(message) === "—" ? t("validation") : t(message) : editor && (!['profile','hours'].includes(editor.kind)||editor.changed.length>0) ? t("unsaved") : ""}</p>
    <Suspense fallback={<p className="rst-panel-loading" role="status">{t('loading')}</p>}>
    {editor ? <form onSubmit={submit} className={`${['profile','hours'].includes(editor.kind)?'rst-profile-editor':'rst-card'} rst-editor${editor.kind === 'hours' ? ' rst-hours-editor' : ''}${editor.kind === "items" ? " rst-portion-editor" : ""}`} aria-label={editor.kind==='profile'?profileEdit[editor.section??'identity']:t(editor.kind)}>
      <div className="rst-editor-main"><h2>{editor.kind==='profile'?profileEdit[editor.section??'identity']:editor.kind === "items" ? editor.fields.name || t(editor.kind) : editor.kind==="hours"?refinement.hours:t(editor.kind)}</h2>
      <p>{t("editingScope")}</p>
      {editor.kind === "profile"&&editor.section==='address'&&<p>{profileEdit.private}</p>}
      {editor.kind === "items" && <p>{editor.target ? menuCopy.editHelp : menuCopy.createHelp}</p>}
      {["offerings", "copy"].includes(editor.kind) && <><p>{t("timezone_name")}: {selected?.profile.timezone_name ?? t("unknown")}</p><p>{t("timeHelp")}</p></>}
      {editor.kind === "copy" && <p>{t("copyHelp")}</p>}
      {editor.kind === "offerings" && editor.target && <p>{t("dateConfirmation")}</p>}
      <fieldset disabled={busy || Boolean(editor.operation) || editor.blocked} className="rst-fields">
        {editor.kind === "profile"&&editor.section==='identity'&&<>{profileSectionKeys.identity.map(key=>input(key,key==='name'))}<button type="button" className="rst-profile-photo-change" onClick={async()=>{if(!await leaveWork())return;setEditor(null);setPhotoTarget({target:'establishment'});setTab('photos');}}>{profileEdit.photo}</button></>}
        {editor.kind === "profile"&&editor.section==='address'&&<><label>{locationCopy.country}<select value={editor.fields.country_code} onChange={event=>change('country_code',event.target.value)}><option value="">—</option><option value="CD" title={locationCopy.countryChoice}>CD · {locale==="fr"||locale==="ln"?"RDC":"DRC"}</option></select></label>{input('city',true)}{input('commune',editor.fields.city?.trim().toLowerCase()==='kinshasa')}{input('quartier',editor.fields.city?.trim().toLowerCase()==='kinshasa')}<p className="rst-wide" role="status">{locationCopy.zone}: {restaurantZone(editor.fields.country_code,editor.fields.city)??locationCopy.unresolved}</p><div className="rst-wide"><h3>{locationCopy.operational}</h3><p>{locationCopy.operationalHint}</p></div>{(['private_avenue','private_number'] as const).map(key=><label key={key}>{key==='private_avenue'?locationCopy.avenue:locationCopy.number}<input name={key} value={editor.fields[key]??''} onChange={event=>change(key,event.target.value)}/></label>)}<details className="rst-wide"><summary>{locationCopy.map}</summary><p>{locationCopy.mapHint}</p><div className="rst-fields">{(['private_latitude','private_longitude'] as const).map(key=><label key={key}>{key==='private_latitude'?locationCopy.latitude:locationCopy.longitude}<input type="number" step="any" min={key==='private_latitude'?-90:-180} max={key==='private_latitude'?90:180} value={editor.fields[key]??''} onChange={event=>change(key,event.target.value)}/></label>)}</div>{editor.kind==='profile'&&editor.section==='address'&&editor.fields.private_latitude!==''&&editor.fields.private_longitude!==''&&Number.isFinite(Number(editor.fields.private_latitude))&&Number.isFinite(Number(editor.fields.private_longitude))&&Math.abs(Number(editor.fields.private_latitude))<=90&&Math.abs(Number(editor.fields.private_longitude))<=180&&<a className="rst-profile-map-link" href={`https://www.openstreetmap.org/?mlat=${encodeURIComponent(editor.fields.private_latitude)}&mlon=${encodeURIComponent(editor.fields.private_longitude)}#map=16/${encodeURIComponent(editor.fields.private_latitude)}/${encodeURIComponent(editor.fields.private_longitude)}`} target="_blank" rel="noopener noreferrer">{locationCopy.preview}</a>}</details><div className="rst-wide"><h3>{locationCopy.visibility}</h3><label><input type="radio" name="address_visibility" checked={editor.fields.address_visibility!=='public'} onChange={()=>change('address_visibility','broad')}/>{locationCopy.broad}</label><label><input type="radio" name="address_visibility" checked={editor.fields.address_visibility==='public'} onChange={()=>change('address_visibility','public')}/>{locationCopy.show}</label><p>{editor.fields.address_visibility==='public'?locationCopy.publicHint:locationCopy.broadHint}</p></div>{editor.fields.address_visibility==='public'&&<>{input('public_address')}{input('landmark')}</>}{(editor.changed.some(key=>['public_address','landmark','address_visibility'].includes(key))||editor.fields.address_visibility==='public'&&editor.changed.some(key=>['country_code','city','commune','quartier'].includes(key)))&&<label className="rst-wide"><input type="checkbox" required checked={editor.fields.confirm_location==='true'} onChange={event=>change('confirm_location',String(event.target.checked))}/>{editor.fields.address_visibility==='public'?locationCopy.consent:profileEdit.disclosureConsent}</label>}</>}
        {editor.kind === "profile"&&editor.section==='services'&&<div className="rst-wide">{input('service_modes')}<div className="rst-actions"><button type="button" onClick={()=>void openIntakeSection('pickup')}>{profileEdit.pickup}</button><button type="button" onClick={()=>void openIntakeSection('delivery')}>{profileEdit.delivery}</button></div></div>}
        {editor.kind === "categories" && <>{input("name", true)}{input("visible")}</>}
        {editor.kind === "items" && <><div className="rst-wide">{input("name", true)}</div><fieldset className="rst-pricing-model rst-wide"><legend>{design.sell}</legend>{[["UNIT_PRICED", design.unit], ["AMOUNT_PRICED", design.amount], ["UNKNOWN", design.unknown]].map(([value, label]) => <label key={value}><input type="radio" name="pricing_model" checked={editor.fields.pricing_model === value} onChange={() => change("pricing_model", value)}/>{label}</label>)}</fieldset>{editor.fields.pricing_model !== "UNKNOWN" && input("currency", true)}{editor.fields.pricing_model === "UNIT_PRICED" && <>{input("sale_unit_label", true)}{input("unit_price", true)}</>}{editor.fields.pricing_model === "AMOUNT_PRICED" && <>{input("amount_mode",true)}{editor.fields.amount_mode === "flexible" ? <>{input("minimum_amount",true)}{input("amount_step")}</> : <div className="rst-amounts"><p>{t("allowed_amounts")}</p>{(editor.fields.allowed_amounts || "").split(/;\s*/).map((amount, index, amounts) => <div className="rst-amount-row" key={index}><label><span className="sr-only">{t("allowed_amounts")} {index + 1}</span><input required inputMode="decimal" value={amount} onChange={event => change("allowed_amounts", amounts.map((item, i) => i === index ? event.target.value : item).join(";"))}/></label><span>{editor.fields.currency}</span><button type="button" aria-label={`${t("remove")} ${index + 1}`} disabled={amounts.length === 1} onClick={() => change("allowed_amounts", amounts.filter((_, i) => i !== index).join(";"))}>×</button></div>)}<button type="button" className="rst-text-button" onClick={() => change("allowed_amounts", `${editor.fields.allowed_amounts || ""};`)}>+ {design.amounts}</button><p className="rst-field-help">{design.portionHelp}</p>{input("minimum_amount")}</div>}</>}{editor.target ? input("availability", true) : <p className="rst-wide">{menuCopy.unavailable}: {t("temporarily_unavailable")}</p>}{input("visible")}<details className="rst-wide rst-extra-fields" open={editor.method === "POST" || !editor.fields.category_ref}><summary>{design.extras}</summary><div className="rst-fields">{input("category_ref", true)}{input("presentation", true)}{input("description")}{input("permanent")}<p className="rst-wide">{menuCopy.photoHelp}</p></div></details></>}
        {(editor.kind === "offerings" || editor.kind === "copy") && <>{editor.kind === "offerings" && !editor.target && input("item_ref", true)}{input("starts_at", true)}{input("ends_at", true)}{editor.kind === "offerings" && <>{input("visible")}{input("availability", true)}{input("confirm", !editor.target)}</>}</>}
        {editor.kind === "hours" && <div className="rst-wide rst-hours-edit-content"><p>{refinement.zone}: {selected?.profile.timezone_name?.split("/").at(-1)?.replaceAll("_"," ")}</p>{input("known")}{editor.fields.known === "true" ? <RestaurantWeekHours windows={editor.windows} locale={locale} onChange={windows=>changeHours({windows})}/> : <p>{refinement.unknown}</p>}<RestaurantHoursClosures closures={editor.closures} timezone={selected?.profile.timezone_name??null} locale={locale} onChange={closures=>changeHours({closures})}/></div>}
        {["publish", "unpublish"].includes(editor.kind) && <div><p>{t("publication")}: {t(editor.kind)} · {selected?.profile.name}</p>{input("confirm", true)}</div>}
      </fieldset>
      {editor.latest && <aside className="rst-current"><h3>{t("latest")}</h3>{editor.kind==='profile'&&editor.section==='address'&&editor.changed.some(key=>['private_latitude','private_longitude'].includes(key))&&<><p>{profileEdit.pointConflict}</p><p>{locationCopy.latitude}: {display(editor.latest.value.private_latitude)} · {locationCopy.longitude}: {display(editor.latest.value.private_longitude)}</p></>}{details(editor.latest.value, [...profileKeys, 'country_code','private_avenue','private_number', ...itemKeys.filter(k => !profileKeys.includes(k)), "starts_at", "ends_at", "state", "schedule", "exceptional_closures"])}</aside>}
      <div className="rst-actions">
        <button className="button button-primary" disabled={busy || editor.blocked || ['profile','hours'].includes(editor.kind)&&!editor.changed.some(key=>key!=='confirm_location')}>{t(editor.operation ? "retry" : "save")}</button>
        {(editor.blocked || editor.operation) && button("reload", () => void run(reloadCurrent))}
        {editor.latest && button("reconcile", () => reconcile())}
        {button(editor.operation || editor.blocked ? "discard" : "cancel", () => {void leaveWork().then(ok=>{if(ok){setEditor(null);setMessage("");}});})}
      </div>
      </div>{editor.kind === "items" && <aside className="rst-portion-help">{editor.target&&editor.fields.pricing_model==="UNIT_PRICED"&&<fieldset disabled={editor.changed.length>0||Boolean(editor.operation)}><RestaurantCounterOptions key={editor.target} path={path} itemRef={editor.target} binding={binding} locale={locale} onSaved={()=>{setEditor(null);void run(()=>loadTab("items"));}}/></fieldset>}<h3>{menuCopy.preparation}</h3>{editor.target ? <><fieldset className="rst-routing-fieldset" disabled={editor.changed.length>0 || Boolean(editor.operation)}><RestaurantItemRouting key={editor.target} path={path} binding={binding} locale={locale} itemRef={editor.target} page={Math.floor(Math.max(0,routingPage?.items.findIndex(item=>item.item_ref===editor.target)??0)/20)+1} route={routingPage?.items.find(item=>item.item_ref===editor.target)?.station} revision={routingPage?.revision??null} onSaved={async()=>{await loadTab('items');await open('items',{public_ref:editor.target!});}}/></fieldset>{editor.changed.length>0&&<p>{menuCopy.saveDetailsFirst}</p>}<p>{menuCopy.stockHelp}</p><p>{menuCopy.stock}: {stockBindings?.find(value=>value.menu_item_ref===editor.target)?.item_ref??menuCopy.noStock}</p><p>{menuCopy.datedHelp}</p><p>{menuCopy.dated}: {datedOfferings ? datedOfferings.filter(value=>value.item?.public_ref===editor.target&&value.state!=='expired').length||menuCopy.noDated : menuCopy.datedUnknown}</p><div className="rst-menu-editor-links"><button type="button" onClick={()=>itemDestination('offerings')}>{menuCopy.dated}</button>{capabilities.includes('restaurant.inventory')&&<button type="button" onClick={()=>itemDestination('inventory')}>{menuCopy.stock}</button>}<button type="button" onClick={()=>itemDestination('photos')}>{management.photo}</button></div></> : <p>{menuCopy.createHelp}</p>}</aside>}
    </form> : <>
      {!selected ? <><div className="rst-actions"><label>{t("establishments")}<select value={filter} disabled={busy} onChange={event => void run(() => loadList(1, event.target.value))}><option value="">{t("all")}</option>{["draft", "active", "inactive"].map(status => <option key={status} value={status}>{t(status)}</option>)}</select></label>{list?.actions?.includes("create") && button("add", () => void run(() => open("create")))}{button("reload", () => void run(() => loadList()))}</div><div className="rst-grid">{list?.items.map(row => <article className="rst-card" key={row.public_ref}><h2>{row.profile.name}</h2><p>{t(row.status)}</p>{button("edit", () => void run(() => select(row.public_ref)))}</article>)}</div>{list && !list.items.length && <p>{t("empty")}</p>}<div className="rst-actions">{button("previous", () => void run(() => loadList(page - 1)), page <= 1)}{button("next", () => void run(() => loadList(page + 1)), !list || page * 20 >= list.total)}</div></> : <>

        {tab === "categories" && <div className="rst-menu-heading"><h2>{design.menuTitle}</h2><div className="rst-actions"><button type="button" className="rst-text-button" disabled={busy} onClick={() => void run(() => open(tab as Kind))}>+ {design.add}</button>{button("categories", () => void run(() => loadTab(tab === "categories" ? "items" : "categories")))}<button type="button" disabled={busy} onClick={()=>void run(()=>loadTab("batch"))}>{photoText(locale,"batch")}</button></div></div>}
        {tab === 'photos' && <RestaurantPhotoEditor key={`${path}:${photoTarget.target}:${photoTarget.itemRef ?? ''}`} path={path} binding={binding} locale={locale} establishmentName={selected.profile.name || t('restaurants')} {...photoTarget} onFailure={workFailure} onBack={() => void run(() => loadTab(photoTarget.target === 'establishment' ? 'profile' : 'items'))}/>}
        {(tab === 'settings' || tab === 'intake') && <RestaurantSettings key={path+binding+reservationSettingsEntry} path={path} binding={binding} locale={locale} establishment={selected} capabilities={capabilities} capabilitiesKnown={capabilitiesKnown} onOpen={next=>void run(()=>loadTab(next))} onSeated={()=>void run(()=>open('profile',undefined,'services'))} onFailure={workFailure} onIntakeSaved={()=>setSetupRefresh(value=>value+1)} focusService={intakeFocus} fromCalendar={reservationSettingsEntry}/>}
        {tab === 'today' && <RestaurantToday key={`${path}:${binding}`} path={path} binding={binding} locale={locale} zone={selected.profile.timezone_name} canPrepare={kitchenAvailable} canSell={posAvailable} canStock={capabilities.includes('restaurant.inventory')} canReservations={capabilities.includes('restaurant.reservations') && (selected.profile.service_modes?.split(',').some(mode=>mode.trim().toLowerCase()==='eat_there')??false)} canEditIntake={selected.actions.includes('edit')} onOpen={next=>void run(()=>loadTab(next==='kitchen'?'orders':next))}/>}
        {tab === 'orders'  && <RestaurantOrderScreen key={path} path={path} binding={binding} locale={locale} timezone={selected.profile.timezone_name} onFailure={workFailure} onIntake={selected.actions.includes('edit')?()=>void run(()=>loadTab('intake')):undefined} onSelling={()=>void run(()=>loadTab(posAvailable?'pos':'counter'))}/>}
        {tab === 'reservations' && <RestaurantReservationCalendarSeller key={`${path}:${binding}`} path={path} binding={binding} locale={locale} seated={selected.profile.service_modes?.split(',').some(mode=>mode.trim().toLowerCase()==='eat_there')??false} capable={capabilities.includes('restaurant.reservations')} onSettings={()=>void run(async()=>{if(await loadTab('settings'))setReservationSettingsEntry(true);})}/>}
        {tab === 'reviews' && <RestaurantSellerReviews key={path} path={path} binding={binding} locale={locale} onPreview={selected.actions.includes("preview")?()=>void run(()=>loadTab("preview")):undefined}/>}
        {tab === 'service' && posAvailable && <RestaurantService key={path+binding} path={path} binding={binding} locale={locale}/>}
        {tab === 'recovery' && <RestaurantInvoices key={path+binding} path={path} binding={binding} locale={locale} currency="CDF" zone={selected.profile.timezone_name}/>}
        {tab === 'paymentMethods' && <><p className="rst-payment-settings-help">{settingsCopy[locale].paymentHelp}</p><RestaurantPaymentMethods key={path+binding} path={path} binding={binding} locale={locale}/></>}
        {tab === 'daily' && posAvailable && <RestaurantDaily key={path+binding} path={path} binding={binding} locale={locale} profileZone={selected.profile.timezone_name} onOpenBill={()=>void run(()=>loadTab('recovery'))} onOpenMethods={()=>void run(()=>loadTab('paymentMethods'))} onOpenOrders={()=>void run(()=>loadTab('orders'))} onOpenStock={capabilities.includes('restaurant.inventory')?()=>{const url=new URL(location.href);url.searchParams.set('stockFilter','low');history.replaceState(history.state,'',url);void run(()=>loadTab('inventory'));}:undefined}/>}
        {tab === 'inventory' && <RestaurantInventory key={path} path={path} locale={locale} read={readRestaurant} perform={performRestaurant}/>}
        {tab === 'activity' && <RestaurantInsights key={`${path}:${binding}`} path={path} binding={binding} locale={locale} timezone={selected.profile.timezone_name} onFailure={workFailure} onFinance={()=>void run(()=>loadTab(posAvailable?'daily':'recovery'))}/>}
        {tab === 'batch' && <RestaurantMenuBatch key={path} path={path} binding={binding} locale={locale} onFailure={workFailure}/>}
        {tab === "profile" && profileRefreshPending && <section className="rst-profile-refresh" role="status"><p>{profileEdit.refreshPending}</p><button type="button" disabled={busy} onClick={()=>void refreshSavedProfile()}>{profileEdit.refresh}</button></section>}{tab === "profile" && !profileRefreshPending && <RestaurantProfileOverview selected={selected} locale={locale} onEdit={selected.actions.includes('edit')?()=>void run(()=>open('profile',undefined,'identity')):undefined} onAddressEdit={selected.actions.includes('edit')?()=>void run(()=>open('profile',undefined,'address')):undefined} onPreview={selected.actions.includes('preview')?()=>void run(()=>loadTab('preview')):undefined} onSettings={selected.actions.includes('edit')?()=>void run(()=>open('profile',undefined,'services')):undefined} onShare={()=>void run(()=>loadTab('sharing'))} onPhoto={selected.actions.includes('edit')?()=>void leaveWork().then(ok=>{if(ok){setPhotoTarget({target:'establishment'});setTab('photos');}}):undefined} photo={<div className="rst-photo-thumb"><span aria-hidden="true">{selected.profile.name?.trim().charAt(0).toUpperCase()||'R'}</span><RestaurantPhoto src={selected.profile.establishment_photo_url} alt={selected.profile.name||''} sizes="76px"/></div>} publication={<div className="rst-actions">{(['publish','unpublish'] as const).filter(action=>selected.actions.includes(action)).map(action=><span key={action}>{button(action,()=>void run(()=>open(action)))}</span>)}</div>}/> }
        {tab === "sharing" && <RestaurantSharing key={selected.public_ref} establishment={selected.public_ref} name={selected.profile.name||t("restaurants")} binding={binding} locale={locale} isMalewa={selected.profile.food_business_type==='malewa'} whatsappAvailable={selected.actions.includes('links')} onFailure={error}/>}
        {tab === "preview" && <article className="rst-card"><h2>{t("preview")}</h2><p>{t("previewNote")}</p>{preview && details(preview, ["name", "type_label", "description", "location", "opening_status", "opening_information", "service_modes"])}<PrivateMenuPreview key={`${path}:${binding}:${locale}`} path={path} binding={binding} locale={locale} onFailure={workFailure}/></article>}
        {tab === "hours" && hours && <section className="rst-hours-flat"><div className="rst-hours-heading"><div><h2>{refinement.hours}</h2><p>{t(hours.status)} · {hoursZone}{hoursLocalTime&&` · ${hoursLocalTime}`} <small>({restaurantHoursCopy[locale].localTime})</small></p></div>{button("edit", () => void run(() => open("hours")))}</div><dl className="rst-hours-week">{weekdays.map((day,index)=>{const windows=hours.schedule?.windows.filter(w=>w.weekday===index);return <div key={day} aria-current={day===hoursToday?"date":undefined}><dt>{t(day)}</dt><dd>{!hours.schedule?t("unknown"):!windows?.length?t("closed"):windows.map((w,i)=><span key={i}>{w.start}–{w.end}{w.end<=w.start&&<small>{refinement.nextDay}</small>}</span>)}</dd></div>;})}</dl><section className="rst-hours-closures-overview"><h3>{refinement.closures}</h3>{!hours.exceptional_closures.length&&<p>{restaurantHoursCopy[locale].noClosures}</p>}{hours.exceptional_closures.map((c,i)=><p key={i}>{new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeStyle:"short",timeZone:c.timezone_name??selected?.profile.timezone_name??"UTC"}).format(new Date(c.starts_at))} — {new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeStyle:"short",timeZone:c.timezone_name??selected?.profile.timezone_name??"UTC"}).format(new Date(c.ends_at))}</p>)}</section></section>}
{tab === 'items' && <RestaurantMenuWorkspace key={path} path={path} binding={binding} locale={locale} establishmentName={selected.profile.name || t('restaurants')} onOpen={next=>void run(()=>loadTab(next))} onFailure={workFailure} onSaved={()=>setSetupRefresh(value=>value+1)}/>}
{tab === 'offerings' && <RestaurantSpecialsWorkspace key={path} path={path} binding={binding} locale={locale} establishmentName={selected.profile.name || t('restaurants')} onOpen={next=>void run(()=>loadTab(next))} onFailure={workFailure}/>}
{['categories'].includes(tab) && <>{tab === "offerings" && <div className="rst-menu-heading"><h2>{design.daily}</h2><button type="button" className="rst-text-button" disabled={busy} onClick={() => void run(() => open("offerings"))}>+ {design.add}</button></div>}<div className="rst-menu-rows">{rows.map(row => <article className="rst-menu-row" key={row.public_ref}><div className="rst-item-identity">{tab === 'items' && <div className="rst-photo-thumb"><span>{management.noPhoto}</span><RestaurantPhoto src={typeof row.image_url === 'string' ? row.image_url : null} alt={row.name || ''} sizes="64px"/></div>}<div><h2>{row.name ?? row.item?.name}</h2>{tab === "items" && <p>{row.pricing_model === "UNIT_PRICED" ? `${design.unit} · ${display(row.sale_unit_label)}` : row.pricing_model === "AMOUNT_PRICED" ? design.amount : design.unknown}</p>}</div></div>{tab === "items" ? <><p className="rst-price">{row.pricing_model === "UNIT_PRICED" ? `${display(row.unit_price)} ${display(row.currency)} / ${display(row.sale_unit_label)}` : row.pricing_model === "AMOUNT_PRICED" ? row.amount_mode === "flexible" ? `${basicText(locale,"flexibleFrom")} ${display(row.minimum_amount)} ${display(row.currency)}` : `${display(row.allowed_amounts)} ${display(row.currency)}` : design.unknown}</p><div><p className={`rst-availability rst-state-${row.availability}`}>{t(String(row.availability ?? "unknown"))}</p>{row.visible === false && <p>{t("hidden")}</p>}</div></> : details(row, tab === "categories" ? ["visible"] : ["state", "visible", "availability"])}{tab === "offerings" && <p>{localInstant(row.starts_at, String(row.timezone_name))} — {localInstant(row.ends_at, String(row.timezone_name))}</p>}{tab === 'items' && <RestaurantItemRouting key={row.public_ref} path={path} binding={binding} locale={locale} itemRef={row.public_ref} page={rowPage} route={routingPage?.items?.find(item=>item.item_ref===row.public_ref)?.station} revision={routingPage?.revision ?? null} onSaved={async()=>{await loadTab('items',rowPage);}}/>}<div className="rst-actions">{button("edit", () => void run(() => open(tab as Kind, row)))}{tab === 'items' && <button type="button" disabled={busy} onClick={async () => { if(!(await leaveWork()))return; setPhotoTarget({target:'item',itemRef:row.public_ref}); setTab('photos'); }}>{management.photo}</button>}{tab === "offerings" && button("copy", () => void run(() => open("copy", row)))}</div></article>)}</div>{!rows.length && <p className="rst-empty">{t("empty")}</p>}<div className="rst-actions rst-pagination">{button("previous", () => void run(() => loadTab(tab, rowPage - 1)), rowPage <= 1)}<span>{design.page} {rowPage}</span>{button("next", () => void run(() => loadTab(tab, rowPage + 1)), rowPage * 20 >= rowTotal)}</div></>}
      </>}
    </>}
    {selected&&counterScope===path&&<div hidden={!!editor||!['pos','counter'].includes(tab)}><RestaurantCounter key={`${path}:${binding}:${posAvailable}`} path={path} binding={binding} locale={locale} active={!editor&&['pos','counter'].includes(tab)} onFailure={workFailure} pos={posAvailable} onFreeCounter={()=>{setPosAvailable(false);setTab('counter');}}/></div>}
    </Suspense>
    </div></div>
  </section></RestaurantPanelRecoveryContext.Provider>;
}
