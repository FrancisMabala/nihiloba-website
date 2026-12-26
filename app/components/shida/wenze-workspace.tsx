"use client";
import {ManagementTitle} from "./management-ui";
import {BusinessSidebar,BusinessIdentity,BusinessFullscreen,businessSwitchLabel} from "./connected-business-workspace";
import {ManagementSecondaryTabs} from "./management-secondary-tabs";
import bulkCopy from "@/app/lib/wenze-bulk-copy.json";
import {marketplaceLanguagePath} from "@/app/lib/marketplace-navigation";
import {BoutiqueCompletionNotice,boutiquePresentationCopy,boutiquePublicationCopy,WenzeBoutiqueWizard,type BoutiquePresentation} from "./wenze-boutique-wizard";
import {boutiquePayload} from "@/app/lib/wenze-boutique-copy";
import {ShopIcon} from "./wenze-shop-icons";
import {WenzeProductLabels} from "./wenze-product-labels";
import {ordersText} from '@/app/lib/wenze-orders-copy';
import {useWenzeOrderAccess} from './wenze-order-access';
import {shopText,shopState,canChangeShopVisibility,shopUsage} from "@/app/lib/wenze-shop-copy";
import {WenzeShopTrust} from "./wenze-shop-trust";
import "./wenze-shop-design.css";
import {WenzeProductWizard,WenzeDraftPhotos} from "./wenze-product-wizard";
import {creationText,creationMoney} from "@/app/lib/wenze-creation";
import {SavedStock} from "./wenze-saved-stock";
import {SavedProductPage} from "./wenze-saved-product";
import {savedText} from "@/app/lib/wenze-saved";
import "./wenze-saved-product.css";
import {CreationStock} from "./wenze-creation-stock";
import {CreationGallery,PrivatePricing,StockSummary} from "./wenze-creation-summary";
import "./wenze-creation.css";
import {productText} from "@/app/lib/wenze-products-copy";
import "./wenze-products-design.css";
import {sellerImprovements} from "@/app/lib/wenze-seller-improvements";
import {useRouter} from "next/navigation";
import {checkoutText,hasPhysicalStore} from "@/app/lib/wenze-checkout-copy";
import choiceCopy from "@/app/lib/wenze-choice-copy.json";
import {WenzeChoiceEditor,choiceError,type ChoiceRow} from "./wenze-choice-editor";
import editorCopy from "@/app/lib/wenze-editor-copy.json";
import {WenzeProductShare} from "./wenze-product-share";
import {WenzeNavigation,WenzeSubnavigation} from "./wenze-navigation";
import {ManagementSearchField,useDebouncedSearch} from "./management-search-field";
import {wenzeUX} from "@/app/lib/wenze-ux-copy";
import {WenzeLeaveDialog} from "@/app/lib/wenze-work";

import {WenzeCategoryGuidance, categoryVariantOptions} from "./wenze-category-guidance";

import {FulfillmentPreview} from "./wenze-fulfillment-preview";
import {RegistrationQuartier,quartiersFor} from "./registration-quartier";
import {DeliveryZones,deliveryZones} from "./wenze-delivery-zones";
import Image from "next/image";
import {WenzeShareShop} from "./wenze-pos";
import {posText} from "@/app/lib/wenze-pos-copy";
import {useWenzeConfirm} from "./wenze-confirm";
import {wenzeDesignText} from "@/app/lib/wenze-design-copy";
import {SellerWorkspaceIdentity, SellerWorkspaceHeading} from "./seller-workspace";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useWenzeApi, DashboardApiError } from "@/app/lib/wenze-seller-api";
import { useWorkDraft, leaveWork } from "@/app/lib/wenze-work";
import { WenzePaymentPreferences } from "./wenze-payment-preferences";
import { WenzeToday } from "./wenze-today";
import { WenzeOperations } from "./wenze-operations";
import { sellerText } from "@/app/lib/wenze-seller-copy";

import { wenzeCopy, type WenzeKey, type WenzeLocale } from "@/app/lib/wenze-copy";
import "./wenze-workspace.css";
import "./wenze-approved-ux.css";
import "./wenze-product-editor.css";
import { WenzeR6Workspace } from "./wenze-r6-workspace";

type Fields = Record<string, string>;
type Photo = { photo_ref: string; url: string };
type Option = { option_attributes?:Record<string,string>; public_ref: string; label: string; is_available: string; available_stock: number | null; committed_quantity: number };
type Item = { presentation?:BoutiquePresentation|null; cover_image_url?:string|null; opening_hours?:string|null; return_exchange_terms?:string|null; store_type?:unknown; public_ref: string; revision: number; name: string; status: string; visible: string; category: string; city?: string; description?: string; price?: string; currency?: string; condition?: string; price_negotiable?: string; variant_type?: string; available_stock?: number | null; committed_quantity?: number; photos?: Photo[]; variants?: Option[]; catalog_ready?: boolean; order_ready?: boolean; delivery_areas?: string[]; [key: string]: unknown };
type Category = { parent?: string | null; code: string; labels: Record<WenzeLocale, string> };
type Review = { operation_ref: string; revision: number; available_stock?:number|null };
type Plan = { plan: string; source: string; expires_at: string | null; active_products: number; active_product_limit: number; free_import_used: number; free_import_allowance: number; free_import_in_progress: boolean; support_url: string | null };
type Allocation = ChoiceRow;
type Editor = { multiple?:boolean; allocations?: Allocation[]; kind: string; fields: Fields; revision: number; draft_ref?: string; uploads?: string[]; review?: Review; stale?: boolean; latest?: Item };
function boutiqueCompletion(store:Item) {
  const missing:Parameters<typeof BoutiqueCompletionNotice>[0]["missing"]=[];
  if(!store.description?.trim())missing.push("descriptionMissing");
  if(typeof store.profile_image_url!=="string"||!store.profile_image_url.trim())missing.push("photoMissing");
  if(!store.city?.trim())missing.push("cityMissing");
  if(!store.fulfillment_mode)missing.push("methodsMissing");
  const modes=Array.isArray(store.order_ready_methods)?store.order_ready_methods:null;
  if((store.fulfillment_mode==="pickup"||store.fulfillment_mode==="pickup_and_delivery")&&
    (modes?!modes.includes("pickup"):typeof store.address!=="string"||!store.address.trim()))missing.push("pickupMissing");
  if((store.fulfillment_mode==="delivery"||store.fulfillment_mode==="pickup_and_delivery")&&
    modes&&!modes.includes("delivery"))missing.push("deliveryMissing");
  return missing;
}
const enc = encodeURIComponent;
function writeCatalogueFilters(url:URL,query:string,status:string,offset:number){
  for(const [key,value] of [["search",query],["status",status==="active"?"":status],["offset",offset?String(offset):""]]){
    if(value)url.searchParams.set(key,value);else url.searchParams.delete(key);
  }
}

export function WenzeWorkspace({locale,binding,onFlowShop}:{onFlowShop?:(name:string,active:boolean)=>void;locale:WenzeLocale;binding:string}) {
  const boutiqueDraftKey=`shida-boutique-draft:${binding}`;
  const router=useRouter();
  const {request} = useWenzeApi();
  const {confirm,confirmation}=useWenzeConfirm(locale);
  const e=editorCopy[locale], improvements=sellerImprovements[locale];
  const [costAllowed,setCostAllowed]=useState(false);
  const [createdRef,setCreatedRef]=useState<string|null>(null);
  type CostDraft={storeRef:string;productRef:string;targets:(string|null)[];amount:string;currency:string};
  const [pendingCost,setPendingCost]=useState<CostDraft|null>(null);
  async function savePurchaseCost(draft:CostDraft){
    let remaining=[...draft.targets];
    try{for(const variant of draft.targets){
      await request(`wenze/contexts/personal/stores/${enc(draft.storeRef)}/products/${enc(draft.productRef)}/private-cost${variant?'?variant_ref='+enc(variant):''}`,{method:'PUT',body:JSON.stringify({amount:draft.amount,currency:draft.currency,expected_revision:0})});
      remaining=remaining.slice(1);
    }setPendingCost(null);return true;}
    catch(caught){if(caught instanceof DashboardApiError&&[401,403,404].includes(caught.status)){setPendingCost(null);setCostAllowed(false);}else setPendingCost({...draft,targets:remaining});return false;}
  }
  const pc=(key:string)=>productText(locale,key);
  const d=(key:string)=>wenzeDesignText(locale,key);

  const [communes,setCommunes]=useState<string[]>([]);
  const [privatePreview,setPrivatePreview]=useState<{public_ref:string;name:string;description:string;city:string}|null>(null);
  const [shopTab,setShopTab]=useState("products"),[notice,setNotice]=useState("");
  const [checkingSeller,setCheckingSeller]=useState(true),[sellerCheckFailed,setSellerCheckFailed]=useState(false),[checkAttempt,setCheckAttempt]=useState(0);
  const [view,setView]=useState("today");
  const [boutiqueCreated,setBoutiqueCreated]=useState(false);
  const [dashboardOrder,setDashboardOrder]=useState<string|undefined>();
  const st=(key:string)=>sellerText(locale,key);
  const t = (key: string) => key==="options"?wenzeUX(locale,"options"):key==="quick"?e.quick:key==="detailed"?e.detailed:wenzeCopy[locale][key as WenzeKey] ?? "—";
  const context="personal";
  const [stores, setStores] = useState<Item[]>([]), [store, setStore] = useState<Item | null>(null), [product, setProduct] = useState<Item | null>(null);
  const ct=creationText.bind(null,locale);
  const orderAccess=useWenzeOrderAccess(store,locale,view);
  const [products, setProducts] = useState<Item[]>([]), [categories, setCategories] = useState<Category[]>([]), [productCategories,setProductCategories]=useState<Category[]>([]), [currencies, setCurrencies] = useState<string[]>(["CDF", "USD"]);
  const [archived, setArchived] = useState(false), [filter, setFilter] = useState("active"), [search, setSearch] = useState(""), [offset, setOffset] = useState(0), [total, setTotal] = useState(0);
  const debouncedProductSearch=useDebouncedSearch(search,400);
  const [uploadPreviews,setUploadPreviews]=useState<Record<string,string>>({});
  const [editor, setEditor] = useState<Editor | null>(null), [plan, setPlan] = useState<Plan | null>(null), [preview, setPreview] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const creating=editor?.kind==="detailed"||editor?.kind==="quick",created=!!product&&createdRef===product.public_ref&&!editor;
  const savedView=!!product&&!editor&&view==="catalog"&&shopTab==="products"&&!created;
  const [inventoryOrigin,setInventoryOrigin]=useState(false);
  const [focusOption,setFocusOption]=useState('');
  const flowName=created?store?.name??"":"";
  useEffect(()=>{onFlowShop?.(flowName,creating||!!flowName||boutiqueCreated);return()=>onFlowShop?.("",false);},[creating,flowName,onFlowShop,boutiqueCreated]);
  const canGovern = true;
  const [productDirty,setProductDirty]=useState(false);
  const [editorDirty,setEditorDirty]=useState(false);
  const editorHeading=useRef<HTMLHeadingElement>(null);
  const editorKind=editor?.kind,editingProduct=product?.public_ref;
  useEffect(()=>{
    if(!editorKind)return;
    const frame=requestAnimationFrame(()=>{editorHeading.current?.focus({preventScroll:true});editorHeading.current?.scrollIntoView({block:"start",behavior:"auto"});});
    return()=>cancelAnimationFrame(frame);
  },[editorKind,editingProduct]);
  const editorFormId=useId();
  const shopPhotoInput=useRef<HTMLInputElement>(null),coverPhotoInput=useRef<HTMLInputElement>(null);
  const [productTab,setProductTab]=useState("details");
  const u=(key:Parameters<typeof wenzeUX>[1])=>wenzeUX(locale,key);
  useEffect(()=>{if(!editor)setEditorDirty(false);},[editor]);
  useEffect(()=>{if(editor?.kind!=="createStore")return;try{sessionStorage.setItem(boutiqueDraftKey,JSON.stringify({fields:editor.fields,expires:Date.now()+86400000}));}catch{/* The in-memory draft remains available if browser storage is disabled. */}},[editor,boutiqueDraftKey]);

  useEffect(()=>setProductDirty(false),[product?.public_ref,product?.revision]);
  useEffect(()=>{if(product&&!editorDirty)setEditor(old=>old?.kind==="product"&&old.revision!==product.revision?{...old,revision:product.revision}:old);},[product,editorDirty]);
  useWorkDraft(editorDirty||productDirty||!!pendingCost, st("leave"));
  const generation = useRef(0),writeLock=useRef(false);
  const root = `wenze/contexts/${enc(context)}/stores`, storePath = `${root}/${enc(store?.public_ref ?? "")}`, productPath = `${storePath}/products/${enc(product?.public_ref ?? "")}`;

  useEffect(()=>{
    if(view!=="shop"||shopTab!=="settings"||!store?.public_ref)return;
    let current=true;setPlan(null);
    request(`${storePath}/plan`).then(value=>{if(current)setPlan(value as Plan);}).catch(()=>{if(current)setError("unavailable");});
    return()=>{current=false;};
  },[view,shopTab,store?.public_ref,storePath,request]);

  useEffect(() => {
    if (!context) return;
    const ticket = ++generation.current;
    setCheckingSeller(true); setSellerCheckFailed(false);
    setStore(null); setProduct(null); setProducts([]); setEditor(null); setPreview(null); setPlan(null); setError(""); setStores([]);
    request(`${root}?archived=${archived}`).then(async value => {
      if (ticket !== generation.current) return;
      const data = value as { stores: Item[]; kinshasa_communes?:string[]; categories: Category[]; product_categories?: Category[]; currencies?: string[] }; data.stores=data.stores.filter(row=>row.selling_mode!=="individual");setCommunes(data.kinshasa_communes??[]);setStores(data.stores); setCategories(data.categories); setProductCategories(data.product_categories ?? data.categories); setCurrencies(data.currencies?.length ? data.currencies : ["CDF", "USD"]);
      const params = new URLSearchParams(window.location.search), storeRef = params.get("store"), productRef = params.get("product");
      const requested=params.get("view")??"today";
      const destination=productRef?"catalog":["today","catalog","orders","imports","inventory","sales","costs","expenses","money","reports","schedules","receipts","shop"].includes(requested)?requested:"today";
      const [selected,selectedProduct]=await Promise.all([
        storeRef?request(`${root}/${enc(storeRef)}`) as Promise<Item>:Promise.resolve(!archived&&data.stores.length===1?data.stores[0]:null),
        storeRef&&productRef?request(`${root}/${enc(storeRef)}/products/${enc(productRef)}`) as Promise<Item>:Promise.resolve(null)
      ]);
      if(ticket!==generation.current)return;
      setView(destination);
      if (selected) {
        if(selected.selling_mode==="individual"){router.replace(`${locale==="en"?"":`/${locale}`}/shida/wenze/sell`);return;}
        setStore(selected);
        setProduct(selectedProduct);
        if(destination==="catalog"&&selected.status==="active"){
          const query=params.get("search")??"", status=params.get("status")??"active", page=Number(params.get("offset"));
          const listStatus=["active","hidden","archived","all"].includes(status)?status:"active";
          setFilter(listStatus);setSearch(query);
          await loadProducts(selected,Number.isSafeInteger(page)&&page>=0&&page%20===0?page:0,listStatus,query);
        }
        if(ticket!==generation.current)return;
        const order=params.get("order");if(destination==="orders"&&order&&/^[A-Za-z0-9_-]{1,100}$/.test(order))setDashboardOrder(order);if(destination==="shop")setShopTab(selected.status==="active"?"shopDetails":"settings");
      }
    }).catch(() => { if (ticket === generation.current) {setError("unavailable");setSellerCheckFailed(true);} }).finally(()=>{if(ticket===generation.current)setCheckingSeller(false);});
  }, [context, archived, checkAttempt]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep history content in sync, including the non-finance page we entered from.
  const historyIndex=useRef(0);
  useEffect(()=>{historyIndex.current=Number(history.state?.wenzePageIndex??0);history.replaceState({...history.state,wenzePageIndex:historyIndex.current},'',location.href);},[]);
  useEffect(()=>{const restore=()=>{const params=new URLSearchParams(location.search),next=params.get("view")??"today";
    if(params.get("store")!==store?.public_ref||next===view)return;
    if(!["today","catalog","orders","imports","inventory","sales","costs","expenses","money","reports","schedules","receipts","shop"].includes(next))return;
    const index=Number(history.state?.wenzePageIndex??0),delta=historyIndex.current-index;
    void leaveWork().then(ok=>{if(!ok){if(delta)history.go(delta);return;}historyIndex.current=index;
      setEditor(null);setEditorDirty(false);setProductDirty(false);setPendingCost(null);setProduct(null);setPlan(null);setView(next);
      // Reuse canonical initialization for product/order/shop destinations.
      if(!["money","costs","expenses","reports","schedules","receipts"].includes(next))setCheckAttempt(value=>value+1);
    });
  };window.addEventListener("popstate",restore);return()=>window.removeEventListener("popstate",restore);},[store?.public_ref,view]);

  async function run(work: () => Promise<void>) {
    if(writeLock.current)return;writeLock.current=true;
    setBusy(true); setError(""); setNotice(""); const ticket = generation.current;
    try { await work(); }
    catch (caught) {
      if (ticket !== generation.current) return;
      if(caught instanceof DashboardApiError && ["wenze_active_customer_activity","wenze_active_stock_obligation","wenze_active_stock_count","wenze_shared_inventory_reconciliation_required","wenze_allocation_mismatch"].includes(caught.detail??"")){
        const key=caught.detail==="wenze_active_stock_count"?"count":caught.detail==="wenze_shared_inventory_reconciliation_required"?"reconcile":caught.detail==="wenze_allocation_mismatch"?"mismatch":"active";
        setError("choices:"+key);
      } else if (caught instanceof DashboardApiError && caught.kind === "conflict" && (creating||editor?.kind === "createStore")) {
        setError("conflict");
      } else if (caught instanceof DashboardApiError && caught.kind === "conflict") {
        setError("conflict");
        try {
          const editingStore = editor?.kind === "store" || editor?.kind === "fulfillment";
          const latest = await request(product && !editingStore ? productPath : storePath) as Item;
          if (ticket !== generation.current) return;
          if (product && !editingStore) setProduct(latest); else setStore(latest);
          let review: Review | undefined;
          if (editor?.review) review = await send(`${productPath}/operations/${editor.kind === "duplicate" ? "duplication" : "conversion"}/preflight`, "POST", {}) as Review;
          setEditor(old => old ? { ...old, revision: review?.revision ?? latest.revision, review: review ?? old.review, stale: true, latest } : null);
        } catch { setError("unavailable"); setStore(null); setProduct(null); setEditor(null); }
      } else if (creating&&caught instanceof DashboardApiError&&caught.status!==401) {
        if(caught.status===403||caught.status===404){setCostAllowed(false);setEditor(old=>old?{...old,fields:{...old.fields,purchase_price:""}}:null);}
        setError("unavailable");
      } else if (caught instanceof DashboardApiError && [401,403,404].includes(caught.status)) { setError("unavailable"); setPendingCost(null);setStore(null); setProduct(null); setStores([]); setProducts([]); setEditor(null); setPreview(null); setPlan(null); } else if (caught instanceof DashboardApiError && caught.kind === "validation") setError("validation");
      else { setError("unavailable"); }
    } finally { writeLock.current=false;setBusy(false); }
  }
  async function send(path: string, method: string, data: unknown) { return request(path, { method, body: JSON.stringify(data) }); }
  async function reloadStores() { const data = await request(`${root}?archived=${archived}`) as { stores: Item[] }; data.stores=data.stores.filter(row=>row.selling_mode!=="individual");setStores(data.stores); }
  const [labelSelection,setLabelSelection]=useState<string[]>([]),[batchLabels,setBatchLabels]=useState(false);
  const catalogueCriteria=useRef({status:"active",query:""});
  const catalogueScroll=useRef(0),restoreCatalogueScroll=useRef(false);
  async function loadProducts(selected = store, page = offset, status = filter, query = search) {
    if (!selected) return;
    const data = await request(`${root}/${enc(selected.public_ref)}/products?status=${enc(status)}&search=${enc(query)}&offset=${page}&limit=20`) as { products: Item[]; total: number };
    catalogueCriteria.current={status,query};
    const url=new URL(window.location.href);
    if(url.searchParams.get("view")==="catalog"&&url.searchParams.get("store")===selected.public_ref){
      writeCatalogueFilters(url,query,status,page);
      window.history.replaceState(null,"",url);
    }
    setProducts(data.products); setTotal(data.total); setOffset(page);setLabelSelection([]);setBatchLabels(false);
    if(restoreCatalogueScroll.current){restoreCatalogueScroll.current=false;requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo(0,catalogueScroll.current)));}
  }
  useEffect(()=>{
    if(view!=="catalog"||shopTab!=="products"||!store||checkingSeller||busy||product||editor||debouncedProductSearch!==search)return;
    if(catalogueCriteria.current.status===filter&&catalogueCriteria.current.query===debouncedProductSearch)return;
    void run(()=>loadProducts(store,0,filter,debouncedProductSearch));
  },[view,shopTab,store,checkingSeller,busy,product,editor,filter,debouncedProductSearch]); // eslint-disable-line react-hooks/exhaustive-deps
  async function manageProduct(row:Item){
    if(!store)return;
    catalogueScroll.current=window.scrollY;
    const selected=await request(`${storePath}/products/${enc(row.public_ref)}`) as Item;
    const {query,status}=catalogueCriteria.current;
    const url=new URL(window.location.href);
    url.searchParams.set("store",store.public_ref);
    url.searchParams.set("view","catalog");
    url.searchParams.set("product",selected.public_ref);
    writeCatalogueFilters(url,query,status,offset);
    window.history.replaceState(null,"",url);
    setSearch(query);setFilter(status);setProduct(selected);setProductTab("details");
    setCreatedRef(null);setEditor(null);setEditorDirty(false);setPreview(null);setPlan(null);
    window.scrollTo(0,0);
  }
  function fieldsOf(item: Item, names: string[]): Fields { return Object.fromEntries(names.map(key => [key, Array.isArray(item[key]) ? (item[key] as string[]).join("\n") : String(item[key] ?? "")])); }
  const sc=(key:string)=>shopText(locale,key);
  const shopFields = ["name", "category", "description", "city", "area", "commune", "quartier", "store_type"];
  const productFields = ["name", "price", "currency", "category", "condition", "description", "price_negotiable"];
  async function openChoices(current: Item) {
    const review=await send(`${productPath}/operations/conversion/preflight`, "POST", {}) as Review;
    setEditor({kind:"conversion",revision:review.revision,review,allocations:current.variant_type?undefined:[],fields:{mode:current.variant_type?"single":"variants",variant_type:categoryVariantOptions(current.category)[0],available_quantity:String(current.available_stock??""),allocations:""}});
    setEditorDirty(false);
  }
  async function openEditor(kind: string) {
    if((editorDirty||productDirty)&&!await leaveWork())return;
    setPreview(null); setPlan(null); setError("");setNotice("");
    if (kind === "createStore") { try{const saved=JSON.parse(sessionStorage.getItem(boutiqueDraftKey)||'null');if(saved?.expires>Date.now()&&saved.fields?.publication_ref&&Object.values(saved.fields).every(v=>typeof v==='string')){setEditor({kind,revision:1,fields:saved.fields});return;}}catch{} setEditor({ kind, revision: 1, fields: { name: "", category: "", city: "", description: "", configure:"no", store_type:"online_only", delivery_currency:"CDF", publication_ref: crypto.randomUUID() } }); return; }
    if (kind === "quick" || kind === "detailed") {
      setUploadPreviews({});setCostAllowed(false);const access=await request(`${storePath}/plan`) as Plan;setCostAllowed(access.plan==="pro");
      const draft = await send(`${storePath}/drafts`, "POST", {}) as { draft_ref: string; revision: number };
      setEditor({ kind, ...draft, uploads: [], fields: { name: "", price: "", currency: "CDF", category: store?.category ?? "", condition: "unspecified", description: "", price_negotiable: "no", available_quantity: "", variant_type: "", allocations: "" } }); return;
    }
    if (!store) return;
    if (kind === "store") setEditor({ kind, revision: store.revision, fields: fieldsOf(store, shopFields) });
    if (kind === "fulfillment") setEditor({ kind, revision: store.revision, fields: { ...fieldsOf(store, ["fulfillment_mode", "area", "commune", "quartier", "address", "landmark", "delivery_fee_type", "delivery_fee", "delivery_currency", "delivery_areas", "preparation_estimate", "delivery_estimate"]), consent: store.public_address_confirmed?"yes":"no" } });
    if (kind === "product" && product) {setProductTab("details");setEditor({ kind, revision: product.revision, fields: fieldsOf(product, productFields) });}
    if(kind==="conversion"&&product){await openChoices(product);return;}
    if (kind === "duplicate" && product) {
      const review=await send(`${productPath}/operations/duplication/preflight`, "POST", {}) as Review;
      setEditor({kind,revision:review.revision,review,fields:{name:product.name,price:product.price??"",currency:product.currency??"CDF",stock_policy:"zero"}});
    }
  }
  function change(key: string, value: string) { setEditorDirty(true); setEditor(old => old ? { ...old, kind:["quick","detailed"].includes(old.kind)&&["condition","description","price_negotiable","available_quantity"].includes(key)?"detailed":old.kind, fields: { ...old.fields, [key]: value } } : null); }
  function categoryFields(){
    if(!editor)return null;
    const value=editor.fields.category||"other",parent=value.split(":")[0];
    const children=productCategories.filter(row=>row.parent===parent);
    return <><label>{e.category}<select value={parent} onChange={event=>change("category",event.target.value)}>{categories.map(row=><option key={row.code} value={row.code}>{row.labels[locale]}</option>)}</select></label>
      <label>{e.type}<select value={value} onChange={event=>change("category",event.target.value)}><option value={parent}>{e.general}</option>{children.map(row=><option key={row.code} value={row.code}>{row.labels[locale]}</option>)}</select></label><p className="wz-category-help">{e.independent}</p></>;
  }
  function input(key: string, options?: string[], required = false, placeholder?:string, label?:string) {
    if (!editor) return null;
    return <label key={key}>{label??(key==="variant_type"?e.choiceType:t(key === "mode" ? "conversion" : key === "fulfillment_mode" ? "fulfillment" : key === "available_quantity" ? "available" : key))}{options ? <select value={editor.fields[key] ?? ""} required={required} onChange={event => change(key, event.target.value)}><option value="">—</option>{options.map(option => <option key={option} value={option}>{key === "currency" || key === "delivery_currency" ? option : key==="mode" ? (option==="single"?e.single:e.multiple) : key==="variant_type"&&option==="option"?e.customChoices:t(option)}</option>)}</select> : key === "category" ? <select value={editor.fields[key]} required onChange={event => change(key, event.target.value)}>{categories.map(category => <option key={category.code} value={category.code}>{category.labels[locale]}</option>)}</select> : ["description", "delivery_areas"].includes(key) ? <textarea value={editor.fields[key] ?? ""} onChange={event => change(key, event.target.value)} /> : <input placeholder={placeholder} value={editor.fields[key] ?? ""} required={required} inputMode={["price", "delivery_fee", "available_quantity"].includes(key) ? "decimal" : "text"} onChange={event => change(key, event.target.value)} />}</label>;
  }
  async function save(event: FormEvent) {
    event.preventDefault(); if (busy || !editor || editor.stale) return;
    const continueChoices=(event.nativeEvent as SubmitEvent).submitter?.getAttribute("data-continue")==="choices";
    if((editor.kind==="conversion"&&editor.fields.mode==="variants"||editor.kind==="detailed"&&(editor.multiple??!!editor.fields.variant_type))&&choiceError(editor.allocations??[],editor.kind==="conversion"?editor.review?.available_stock:undefined))return;
    await run(async () => {
      const f = editor.fields, rev = { expected_revision: editor.revision };
      if (editor.kind === "createStore") { const created=await send(root, "POST", boutiquePayload(f)) as Item; try{sessionStorage.removeItem(boutiqueDraftKey);}catch{} setStore(created);setStores(old=>[...old.filter(row=>row.public_ref!==created.public_ref),created]);setBoutiqueCreated(true);const url=new URL(window.location.href);url.searchParams.set("store",created.public_ref);url.searchParams.set("view","today");url.searchParams.delete("product");window.history.replaceState(null,"",url); }
      else if (editor.kind === "store") {
        const {opening_hours,return_exchange_terms,...identity}=f;
        const fields=Object.fromEntries(Object.entries(identity).filter(([key,value])=>key!=="store_type"||value));
        const physical=(fields.store_type||store?.store_type)==="online_and_physical";
        if(physical&&opening_hours!==undefined&&opening_hours.trim()!==(store?.opening_hours??"").trim())
          fields.opening_hours=opening_hours.trim();
        if(return_exchange_terms!==undefined&&return_exchange_terms.trim()!==(store?.return_exchange_terms??"").trim())
          fields.return_exchange_terms=return_exchange_terms.trim();
        setStore(await send(storePath,"PATCH",{...rev,fields}) as Item);
        await reloadStores();
      }
      else if (editor.kind === "fulfillment") {
        const { consent, ...fields } = f;
        setStore(await send(`${storePath}/fulfillment`, "PUT", { ...rev, public_address_confirmed: consent === "yes", fields: { ...fields, store_type: fields.fulfillment_mode === "delivery" ? "online_only" : "online_and_physical", delivery_areas: deliveryZones(fields.delivery_areas) } }) as Item);
      } else if (editor.kind === "quick" || editor.kind === "detailed") {
        const { available_quantity, variant_type, purchase_price, allocations: unused, ...fields } = f;
        void unused;
        const hasOptions=editor.multiple??!!variant_type;
        const variants = hasOptions ? (editor.allocations ?? []).map(row => ({ label: row.label, ...(row.attributes?{option_attributes:row.attributes}:{}), stock_quantity: row.quantity === "" ? null : Number(row.quantity) })) : [];
        const created = await send(`${storePath}/products`, "POST", { ...rev, ...fields, mode: editor.kind, draft_ref: editor.draft_ref, upload_refs: editor.uploads, stock_quantity: hasOptions||available_quantity === "" ? null : Number(available_quantity), variant_type: hasOptions?variant_type:null, variants }) as Item;
        setCreatedRef(created.public_ref);setProduct(created);setEditor(null);setEditorDirty(false);setProductTab("details");
        if(purchase_price?.trim()&&costAllowed){
          await savePurchaseCost({storeRef:store!.public_ref,productRef:created.public_ref,targets:created.variants?.length?created.variants.map(v=>v.public_ref):[null],amount:purchase_price.trim().replace(',','.'),currency:f.currency});
          return;
        }
        return;
      } else if (editor.kind === "product") { const updated=await send(productPath, "PATCH", { ...rev, fields: f }) as Item;setProduct(updated);setEditor(null);setEditorDirty(false);setNotice(d("savedNotice"));await loadProducts();if(continueChoices&&!updated.variant_type)await openChoices(updated);return; }
      else if (editor.kind === "conversion" || editor.kind === "duplicate") {
        const fields = editor.kind === "duplicate" ? f : { mode: f.mode, variant_type: f.variant_type, available_quantity: f.available_quantity === "" ? null : Number(f.available_quantity), allocations: (editor.allocations ?? []).map(row => ({ label: row.label, ...(row.attributes?{option_attributes:row.attributes}:{}), available_quantity: row.quantity === "" ? null : Number(row.quantity) })) };
        const outcome = await send(`${productPath}/operations/confirm`, "POST", { ...rev, operation_ref: editor.review?.operation_ref, fields }) as { product_ref: string };
        setProduct(await request(`${storePath}/products/${enc(outcome.product_ref)}`) as Item); await loadProducts();
      }
      setEditor(null); setEditorDirty(false);setProductTab("details"); setNotice(d("savedNotice"));
    });
  }
  async function files(list: FileList | null, replace?: string) {
    if (!list || !store) return;
    await run(async () => {
      const refs = [...(editor?.uploads ?? [])]; let current = product;
      if (list.length + (editor?.draft_ref ? refs.length : replace ? 0 : current?.photos?.length ?? 0) > 5) throw new DashboardApiError("validation", 422);
      for (const file of Array.from(list)) {
        if (file.size > 8 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new DashboardApiError("validation", 422);
        const content = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onerror = reject; reader.onload = () => resolve(String(reader.result).split(",")[1]); reader.readAsDataURL(file); });
        const uploaded = await send(`${storePath}/uploads`, "POST", { target_type: editor?.draft_ref ? "product_draft" : "product", target_ref: editor?.draft_ref ?? current?.public_ref, content_base64: content }) as { upload_ref: string };
        if (editor?.draft_ref) { refs.push(uploaded.upload_ref);setUploadPreviews(old=>({...old,[uploaded.upload_ref]:`data:${file.type};base64,${content}`}));setEditorDirty(true); setEditor(old => old ? { ...old, uploads: [...refs] } : null); }
        else if (current) current = await send(productPath + "/photos", "POST", { expected_revision: current.revision, action: replace ? "replace" : "add", photo_ref: replace, upload_ref: uploaded.upload_ref }) as Item;
        if (!editor?.draft_ref) setProduct(current);
      }
      if (editor?.draft_ref) setEditor(old => old ? { ...old, uploads: refs } : null); else setProduct(current);
    });
  }
  async function shopPhoto(kind:"profile"|"cover",file?:File,remove=false) {
    if(!store||store.status!=="active")return;
    const ticket=generation.current, reference=store.public_ref, revision=store.revision;
    const target=kind==="cover"?"store_cover":"store_profile";
    await run(async()=>{
      let uploadRef:string|null=null;
      if(!remove){
        if(!file||!file.size||file.size>8*1024*1024||!["image/jpeg","image/png","image/webp"].includes(file.type))
          throw new DashboardApiError("validation",422);
        const content=await new Promise<string>((resolve,reject)=>{
          const reader=new FileReader();
          reader.onerror=reject;
          reader.onload=()=>resolve(String(reader.result).split(",")[1]);
          reader.readAsDataURL(file);
        });
        if(ticket!==generation.current)return;
        const uploaded=await send(storePath+"/uploads","POST",{target_type:target,target_ref:reference,content_base64:content}) as {upload_ref:string};
        uploadRef=uploaded.upload_ref;
      }
      if(ticket!==generation.current)return;
      const updated=await send(storePath+"/"+kind+"-photo","PUT",{expected_revision:revision,upload_ref:uploadRef}) as Item;
      if(ticket!==generation.current||updated.public_ref!==reference)return;
      setStore(current=>current?.public_ref===reference?updated:current);
      setStores(rows=>rows.map(row=>row.public_ref===reference?updated:row));
      setEditor(old=>old?.kind==="store"?{...old,revision:updated.revision}:old);
      setNotice(d("savedNotice"));
    });
  }
  async function lifecycle(action: string, entity: Item, path: string) {
    const ticket=generation.current;
    await run(async()=>{await confirm(t(action),d(action+"Help"),async()=>{
      if(ticket!==generation.current)return;
      const updated=await send(`${path}/lifecycle/${action}`,"POST",{expected_revision:entity.revision}) as Item;
      if(ticket!==generation.current||updated.public_ref!==entity.public_ref)return;
      if(entity.public_ref.startsWith("WNP_"))setProduct(current=>current?.public_ref===entity.public_ref?updated:current);
      else{
        setStore(current=>current?.public_ref===entity.public_ref?updated:current);
        setStores(rows=>rows.map(row=>row.public_ref===entity.public_ref?updated:row));
      }
      setNotice(d("savedNotice"));
    });});
  }
  async function selectProductTab(tab:string){
    if((editorDirty||productDirty)&&!await leaveWork())return;setError("");setNotice("");setProductDirty(false);setEditorDirty(false);setProductTab(tab);
    setEditor(null);
  }
  const button = (label: string, action: () => void) => <button type="button" className={["quick","create"].includes(label)?"seller-primary":undefined} disabled={busy} onClick={action}>{t(label)}</button>;
  if(checkingSeller||sellerCheckFailed)return <main className="rst container wz-seller-setup seller-setup"><p role={sellerCheckFailed?"alert":"status"}>{sellerCheckFailed?st("sellerCheckFailed"):st("checkingSeller")}</p>{sellerCheckFailed&&<button onClick={()=>setCheckAttempt(value=>value+1)}>{st("refresh")}</button>}</main>;
  if(editor?.kind==="createStore")return <main className="container"><WenzeLeaveDialog locale={locale}/>{error&&<p role="alert">{t(error)}</p>}<WenzeBoutiqueWizard locale={locale} fields={editor.fields} change={change} categories={categories} busy={busy} onSave={save} onCancel={()=>void leaveWork().then(ok=>{if(ok){try{sessionStorage.removeItem(boutiqueDraftKey);}catch{}setEditor(null);setEditorDirty(false);}})} label={t}/></main>;
  if(boutiqueCreated&&store)return <main className="wc-welcome"><section className="wc-card"><Image priority unoptimized src="/images/wenze-welcome-shop.svg" width={300} height={192} alt=""/><h2>{ct("welcome")}</h2><ManagementTitle>{store.name}</ManagementTitle><p>{ct("congrats")}<br/>{ct("firstQuestion")}</p>{store.presentation?.required_for_publication&&store.visible==="false"&&<p>{boutiquePublicationCopy[locale].private}</p>}{error&&<p role="alert">{t(error)}</p>}<button type="button" className="seller-primary" disabled={busy} onClick={()=>void run(async()=>{await openEditor("detailed");setView("catalog");setShopTab("products");setBoutiqueCreated(false);})}>{ct("first")}</button><button type="button" className="wc-link" disabled={busy} onClick={()=>{setBoutiqueCreated(false);void navigate(store.presentation?.required_for_publication&&store.visible==="false"?"shop":"today");}}>{ct("manage")}</button></section></main>;
  if(!stores.length&&!store)return <main className="rst container wz-seller-setup seller-setup"><WenzeLeaveDialog locale={locale}/><p className="eyebrow">SHIDA / WENZE</p><ManagementTitle>{st("setupTitle")}</ManagementTitle><p>{st("setupNote")}</p>{error&&<p role="alert">{error.startsWith("choices:")?choiceCopy[locale][error.slice(8) as keyof typeof choiceCopy.en]:t(error)}</p>}<button className="button button-primary" onClick={()=>void openEditor("createStore")}>{t("create")}</button><label className="wz-archived-choice"><input type="checkbox" checked={archived} onChange={event=>setArchived(event.target.checked)}/>{t("archived")}</label></main>;
  const displayView=view==="sales"&&!hasPhysicalStore(store)?"orders":view;
  async function navigate(tab:string, page=0, filters:Record<string,string>={}){
    if(tab==="sales"&&!hasPhysicalStore(store))tab="orders";
    if(!await leaveWork())return;
    setEditor(null);setEditorDirty(false);setProductDirty(false);setPendingCost(null);setPreview(null);setPlan(null);
    setInventoryOrigin(false);setFocusOption("");setView(tab);setDashboardOrder(undefined);setProduct(null);if(tab==="shop"){setShopTab("shopDetails");setProduct(null);}else if(tab==="catalog")setShopTab("products");
    if(tab==="catalog"&&store)void run(()=>loadProducts(store,page));
    const url=new URL(window.location.href);url.searchParams.set("view",tab);for(const key of ["bucket","order","orderSearch","orderOffset","stockFilter","stockSearch","costFilter","costCurrency","reportZone","period","openExpense"])url.searchParams.delete(key);for(const [key,value] of Object.entries(filters))url.searchParams.set(key,value);url.searchParams.delete("product");if(store)url.searchParams.set("store",store.public_ref);if(["money","costs","expenses","reports","schedules","receipts"].includes(tab)||["money","costs","expenses","reports","schedules","receipts"].includes(view))window.history.pushState({...window.history.state,wenzePageIndex:++historyIndex.current},"",url);else window.history.replaceState(window.history.state,"",url);
  }
  function navigateInventoryReturn(){
    setProduct(null);setProductTab("details");setInventoryOrigin(false);setFocusOption("");setView("inventory");
    const url=new URL(location.href);url.searchParams.delete("product");url.searchParams.set("view","inventory");window.history.replaceState(null,"",url);
  }
  async function createFromCatalogue(){
    await navigate("catalog");
    await run(()=>openEditor("quick"));
  }
  let savedContent;
  if(savedView&&store&&product){
    const detail=()=>{if(inventoryOrigin){void navigateInventoryReturn();return;}setProductTab("details");setError("");setNotice("");};
    const category=productCategories.find(c=>c.code===product.category)?.labels[locale]??categories.find(c=>c.code===product.category)?.labels[locale]??product.category;
    const canShare=store.status==="active"&&store.visible==="true"&&product.status==="active"&&product.visible==="true";
    savedContent=<div className="wd-flow">{confirmation}{error&&<p role="alert">{error.startsWith("choices:")?choiceCopy[locale][error.slice(8) as keyof typeof choiceCopy.en]:t(error)}</p>}
    {productTab==="options"?<SavedStock initialFocus={focusOption} key={product.public_ref} locale={locale} product={product} path={productPath} onDone={detail} onUpdate={p=>setProduct(p as Item)} onConvert={()=>void run(()=>openEditor("conversion"))}/>:
    productTab==="labels"||productTab==="photos"?<><button className="wd-back" onClick={detail}>← {savedText(locale,"backProduct")}</button>{productTab==="labels"?<WenzeProductLabels storeRef={store.public_ref} productRefs={[product.public_ref]} locale={locale}/>:<section className="wc-card"><h3>{t("photos")}</h3><p>{t("photoHint")}</p><label>{t("upload")}<input disabled={busy} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={event => void files(event.target.files)} /></label><p>{product.photos?.length??0} / 5</p><div className="wp-gallery">{product.photos?.map((photo,index) => <article className="wz-card" key={photo.photo_ref}>{/* Hosted URLs come only from the protected backend. */}<Image unoptimized src={photo.url} alt={product.name} width="220" height="180" />{index===0&&<span className="wp-cover">{pc("mainPhoto")}</span>}<details><summary>{pc("photoActions")}</summary><div className="wz-actions">{["cover", "earlier", "later", "remove"].map(action => <button key={action} disabled={busy} onClick={() => void run(async () => setProduct(await send(`${productPath}/photos`, "POST", { expected_revision: product.revision, action, photo_ref: photo.photo_ref }) as Item))}>{t(action)}</button>)}</div><label>{t("replace")}<input disabled={busy} type="file" accept="image/jpeg,image/png,image/webp" onChange={event => void files(event.target.files, photo.photo_ref)} /></label></details></article>)}</div></section>}</>:
    <SavedProductPage key={productPath} locale={locale} product={product} category={category} path={productPath} pending={!!pendingCost&&pendingCost.productRef===product.public_ref&&costAllowed} retry={()=>run(async()=>{if(pendingCost)await savePurchaseCost(pendingCost);})} onBack={()=>{restoreCatalogueScroll.current=true;void navigate("catalog",offset);}} onStock={()=>void selectProductTab("options")} onLabels={()=>void selectProductTab("labels")} onPhotos={()=>void selectProductTab("photos")} onEdit={()=>void run(()=>openEditor("product"))} onShare={()=>void run(async()=>setPreview(await request(productPath+"/preview") as Record<string,unknown>))}
      actions={<>{product.status==="active"&&button("duplicate",()=>void run(()=>openEditor("duplicate")))}{button(product.status!=="active"?"restore":product.visible==="true"?"hide":"show",()=>void lifecycle(product.status!=="active"?"restore":product.visible==="true"?"hide":"show",product,productPath))}{product.status==="active"&&button("archive",()=>void lifecycle("archive",product,productPath))}</>}/>}
    {preview&&<WenzeProductShare locale={locale} data={preview} visible={canShare} onClose={()=>setPreview(null)}/>}</div>;
  }
  if(store&&(creating||created)){
    const f=editor?.fields??{},multi=editor?.multiple??!!f.variant_type,rows=multi?(editor?.allocations??[]):[],shirt=!!f.category?.startsWith("fashion_clothing");
    const images=(editor?.uploads??[]).map(ref=>uploadPreviews[ref]).filter(Boolean);
    const categoryName=productCategories.find(row=>row.code===f.category)?.labels[locale]??categories.find(row=>row.code===f.category)?.labels[locale]??f.category;
    const creationContent=<>
    {creating&&editor?<WenzeProductWizard shopName={store?.name} key={editor.draft_ref} locale={locale} shirt={shirt} busy={busy} validPhotos={!!editor.uploads?.length} validChoices={!multi||(!choiceError(rows)&&rows.every(r=>r.quantity!==""))} blocked={editor.stale} feedback={error&&<p role="alert">{t(error)}</p>} onSave={save} onCancel={()=>void leaveWork().then(ok=>{if(ok)setEditor(null);})}
      basic={<div className="wc-grid wc-info"><div className="wc-card"><h3>{ct("product")}</h3><label>{ct("name")}<input required maxLength={200} value={f.name} onChange={ev=>change("name",ev.target.value)}/></label>{categoryFields()}{input("description")}<details><summary>{ct("extra")}</summary><WenzeCategoryGuidance category={f.category} locale={locale}/>{input("condition",["new","like_new","used","other","unspecified"])}</details></div>
      <div className="wc-card"><h3>{ct("prices")}</h3><div className="wc-grid">{input("currency",currencies,true)}<label>{ct("sale")}<input required inputMode="decimal" pattern="[0-9]{1,12}([.][0-9]{1,2})?" value={f.price} onChange={ev=>change("price",ev.target.value.replace(",","."))}/></label></div><label className="wc-toggle">{t("price_negotiable")}<input role="switch" type="checkbox" checked={f.price_negotiable==="yes"} onChange={ev=>change("price_negotiable",ev.target.checked?"yes":"no")}/></label>{costAllowed&&<PrivatePricing locale={locale} fields={f} change={change}/>}</div></div>}
      photos={<WenzeDraftPhotos locale={locale} refs={editor.uploads??[]} previews={uploadPreviews} busy={busy} onFiles={list=>void files(list)} onChange={refs=>{setEditorDirty(true);setEditor({...editor,uploads:refs});}}/>}
      variations={<CreationStock locale={locale} category={f.category} rows={rows} multiple={multi} onMode={multiple=>{setEditorDirty(true);setEditor({...editor,multiple});}} quantity={f.available_quantity} onQuantity={q=>change("available_quantity",q)} onRows={(next,kind)=>{setEditorDirty(true);setEditor({...editor,kind:"detailed",multiple:true,allocations:next,fields:{...f,variant_type:kind}});}}/>}
      review={edit=><div className="wc-grid wc-review"><div className="wc-card"><div className="wc-grid wc-review-media"><div><CreationGallery images={images} name={f.name}/><button className="wc-link" type="button" onClick={()=>edit(1)}>{ct("editPhotos")}</button></div><div><h3>{f.name}</h3><h4>{ct("sale")}</h4><b className="wc-price">{creationMoney(locale,f.price,f.currency)}</b><p>{categoryName}</p><p>{f.description}</p><button className="wc-link" type="button" onClick={()=>edit(0)}>{ct("editInfo")}</button></div></div>{costAllowed&&f.purchase_price?.trim()&&<details><summary>{ct("prices")} · {ct("cost")}</summary><PrivatePricing locale={locale} fields={f}/></details>}</div><div className="wc-card"><div className="wc-between"><h3>{ct("stock")}</h3><button className="wc-link" type="button" onClick={()=>edit(2)}>{ct("editStock")}</button></div><StockSummary locale={locale} rows={rows} quantity={f.available_quantity}/></div></div>}/>
    :product&&<section className="wc-card wp-created"><ManagementTitle><span aria-hidden="true">✓</span> {ct("created",{shop:store.name})}</ManagementTitle><div className="wc-saved-grid">{product.photos?.[0]?.url&&<Image unoptimized className="wc-main-photo" src={product.photos[0].url} width={420} height={520} alt={product.name}/>}<div><h2>{product.name}</h2><h4>{ct("sale")}</h4><b className="wc-price">{creationMoney(locale,product.price??"",product.currency??"")}</b><h4>{ct("savedStock")}</h4><StockSummary compact locale={locale} quantity={String(product.available_stock??"")} rows={(product.variants??[]).map(v=>({label:v.label,attributes:v.option_attributes,quantity:String(v.available_stock??"")}))}/><div className="wc-actions"><button className="seller-primary" onClick={()=>{setCreatedRef(null);setProductTab("details");const url=new URL(window.location.href);url.searchParams.set("view","catalog");url.searchParams.set("store",store.public_ref);url.searchParams.set("product",product.public_ref);window.history.replaceState(null,"",url);}}>{posText(locale,"viewProduct")}</button><button disabled={busy} onClick={()=>void run(async()=>{if(pendingCost&&!await leaveWork())return;await openEditor("quick");setCreatedRef(null);setPendingCost(null);setProduct(null);})}>{posText(locale,"addAnother")}</button></div></div></div>
    {pendingCost&&costAllowed&&<div className="wc-warning" role="status"><strong><ShopIcon name="cash"/>{ct("pending")}</strong><button disabled={busy} onClick={()=>void run(async()=>{await savePurchaseCost(pendingCost);})}>{ct("retryCost")}</button></div>}<WenzeProductLabels confirmation onOpen={()=>{setCreatedRef(null);setProductTab("labels");}} storeRef={store.public_ref} productRefs={[product.public_ref]} locale={locale}/>{error&&<p role="alert">{t(error)}</p>}</section>}</>;
    if(created)return <main className="wc-flow"><aside>{created&&<SellerWorkspaceIdentity mark="W" title="Wenze" subtitle={t("personal")}/>}<WenzeNavigation showOrders={orderAccess.visible} physical={hasPhysicalStore(store)} locale={locale} view="catalog" onNavigate={tab=>navigate(tab)}/></aside><div className="wc-content"><WenzeLeaveDialog locale={locale}/>{creationContent}</div></main>;
    savedContent=creationContent;
  }
  const businessIdentity=<BusinessIdentity className="wz-store-selector" name={store?.name||t("shops")} photo={typeof store?.profile_image_url==='string'?store.profile_image_url:null} switchLabel={businessSwitchLabel(locale,"shop")} switchControl={store&&stores.length>1?<select aria-label={businessSwitchLabel(locale,"shop")} value={store.public_ref} disabled={busy} onChange={async event=>{const ref=event.target.value;if(!await leaveWork())return;await run(async()=>{
      const selected=await request(`${root}/${enc(ref)}`) as Item;
      setEditor(null);setEditorDirty(false);setProductDirty(false);setPendingCost(null);setProduct(null);setPreview(null);setPlan(null);setProducts([]);setSearch("");setFilter("active");setStore(selected);setDashboardOrder(undefined);setShopTab(view==="shop"?"shopDetails":"products");
      const destination=view==="sales"&&!hasPhysicalStore(selected)?"orders":view;setView(destination);
      const url=new URL(window.location.href);url.searchParams.set("store",ref);url.searchParams.set("view",destination);url.searchParams.delete("product");url.searchParams.delete("count");for(const key of ["search","status","offset","order","bucket","orderSearch","orderOffset"])url.searchParams.delete(key);window.history.replaceState(null,"",url);
      if(destination==="catalog")await loadProducts(selected,0,"active","");
    });}}>{stores.map(row=><option key={row.public_ref} value={row.public_ref}>{row.name}</option>)}</select>:undefined}/>;
  return <main className={`rst container rst-management wz-personal seller-workspace shida-responsive connected-workspace ${displayView==="shop"?"ws-shop":""} ${editor&&product?"wz-editing-product":""}`}><div className="rst-management-layout seller-layout">
    <BusinessSidebar locale={locale} identity={businessIdentity} current={displayView}>
      <WenzeNavigation showOrders={orderAccess.visible} physical={hasPhysicalStore(store)} locale={locale} view={displayView} onNavigate={tab=>navigate(tab)}/>

    </BusinessSidebar><div className="rst-management-content wz seller-content"><WenzeLeaveDialog locale={locale}/>
    {!creating&&<SellerWorkspaceHeading visibility={store&&!editor&&!product&&["today","sales","orders","catalog","inventory","shop"].includes(displayView)?"accessible":"visible"} eyebrow="Wenze" title={displayView==="orders"?ordersText(locale,"title"):["money","costs","expenses","reports","schedules","receipts"].includes(displayView)?u("money"):displayView==="shop"?u("shop"):displayView==="catalog"?u("productsStock"):displayView==="imports"?bulkCopy[locale].title:displayView==="sales"?checkoutText(locale,"counter"):displayView==="receipts"?posText(locale,"receipts"):st(displayView)} actions={!['today','orders','sales','shop'].includes(displayView)?<BusinessFullscreen locale={locale}/>:undefined}/>}
    {!creating&&<WenzeSubnavigation physical={hasPhysicalStore(store)} locale={locale} view={displayView} onNavigate={tab=>navigate(tab)}/>}
    {savedContent ?? (displayView==="today"?<WenzeToday key={store?.public_ref??"none"} store={store} stores={stores} locale={locale} onChoose={row=>{setStore(row as Item);setProduct(null);}} onNavigate={(tab,filters)=>void navigate(tab,0,filters)} onOpenOrder={ref=>void navigate("orders").then(()=>setDashboardOrder(ref))}/>:displayView==="orders"||displayView==="imports"?<WenzeR6Workspace orderingUnavailable={store?.order_ready===false} noOrderHistory={orderAccess.empty} onCheckout={hasPhysicalStore(store)?()=>void navigate("sales"):undefined} onShop={()=>void navigate("shop")} key={`${displayView}:${store?.public_ref}:${dashboardOrder??""}`} context={context} locale={locale} initialView={displayView} onCreate={displayView==="imports"?createFromCatalogue:undefined} onProducts={()=>void navigate("catalog")} initialOrder={dashboardOrder} initialStore={store?.public_ref} ordersOnly={displayView==="orders"}/>:!["catalog","shop"].includes(displayView)?<WenzeOperations categoryOptions={productCategories} key={`${store?.public_ref}:${displayView}`} store={store} locale={locale} view={displayView==="money"?"reports":displayView} summaryOnly={displayView==="money"} onCreate={createFromCatalogue} onEditStock={(ref,option)=>void run(async()=>{
        const selected=await request(storePath+"/products/"+enc(ref)) as Item;
        setProduct(selected);setCreatedRef(null);setProductTab("options");setShopTab("products");setInventoryOrigin(true);setFocusOption(option??"");setView("catalog");
      })} onChoose={()=>setView("catalog")}/>:<>
    {confirmation}{pendingCost&&<div role="status"><p>{improvements.pending}</p><button disabled={busy} onClick={()=>void run(async()=>{await savePurchaseCost(pendingCost);})}>{improvements.retry}</button></div>}{notice&&<p role="status">{notice}</p>}{error && <p role="alert">{error.startsWith("choices:")?choiceCopy[locale][error.slice(8) as keyof typeof choiceCopy.en]:t(error)}</p>}{busy && <p role="status">{t("loading")}</p>}
    {!store ? <section><h2>{t("shops")}</h2><div className="wz-actions">{canGovern && button("create", () => void openEditor("createStore"))}<label><input type="checkbox" checked={archived} onChange={event => setArchived(event.target.checked)} />{t("archived")}</label></div>{stores.length === 0 && <p>{t("empty")}</p>}<div className="wz-grid">{stores.map(row => <button className="wz-card" key={row.public_ref} onClick={() => void run(async () => { setStore(await request(`${root}/${enc(row.public_ref)}`) as Item); if(row.status==="active")await loadProducts(row, 0);else{setView("shop");setShopTab("settings");} })}><strong>{row.name}</strong><span>{row.city}</span><span>{t(row.catalog_ready ? "ready" : "setup")}</span></button>)}</div></section> : <>
      {displayView==="shop"&&<section className="wz-shop-header"><div className="wz-shop-identity">{typeof store.profile_image_url==="string"&&store.profile_image_url?<Image unoptimized src={store.profile_image_url} alt="" width={64} height={64}/>:<span className="wz-photo-fallback">{(store.name||'').slice(0,1)}</span>}<div className="ws-shop-name"><h2>{store.name}</h2><span className="wz-status" data-state={shopState(store.status,store.visible)}>{["suspended","unknown"].includes(shopState(store.status,store.visible))?sc(shopState(store.status,store.visible)):t(shopState(store.status,store.visible))}</span></div><div className="ws-shop-metadata"><p><ShopIcon name="tag"/>{categories.find(c=>c.code===store.category)?.labels[locale]??store.category}</p><p><ShopIcon name="pin"/>{[store.city,store.commune,store.area].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join(" · ")}</p><p><ShopIcon name="shop"/>{store.store_type?t(String(store.store_type)):"—"}</p></div><div className="ws-shop-actions">{shopTab==="shopDetails"&&<details className="ws-upload"><summary>{sc(store.profile_image_url?"replacePhoto":"choosePhoto")}</summary><input ref={shopPhotoInput} className="wz-visually-hidden" tabIndex={-1} aria-label={sc("photo")} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy||store.status!=="active"} onChange={e=>{void shopPhoto("profile",e.target.files?.[0]);e.target.value="";}}/><button disabled={busy||store.status!=="active"} onClick={()=>shopPhotoInput.current?.click()}>{t("upload")}</button>{!!store.profile_image_url&&<button className="ws-remove" disabled={busy||store.status!=="active"} onClick={()=>void shopPhoto("profile",undefined,true)}>{t("remove")}</button>}<small>{sc("photoHint")}</small><small>{boutiquePresentationCopy[locale].photo}</small></details>}{store.test_shop===true&&<span>{sc("testPrivate")}</span>}{store.status==="active"&&store.visible==="true"&&store.catalog_ready&&store.test_shop!==true?<a href={marketplaceLanguagePath(`/shida/wenze/${encodeURIComponent(store.public_ref)}`,locale)} target="_blank" rel="noreferrer">{sc("view")} <ShopIcon name="externalLink"/></a>:<button type="button" disabled={busy} onClick={()=>void run(async()=>{setPrivatePreview(await request(storePath+"/preview") as typeof privatePreview);})}>{sc("privatePreview")}</button>}<BusinessFullscreen locale={locale}/></div></div>
      {privatePreview?.public_ref===store.public_ref&&<aside className="ws-private-preview"><h3>{privatePreview.name}</h3><p>{privatePreview.city}</p><p>{privatePreview.description}</p><button onClick={()=>setPrivatePreview(null)}>{t("close")}</button></aside>}
      <ManagementSecondaryTabs label={t("shops")} className="wz-shop-tabs ws-shop-section-tabs" tabs={(["shopDetails","fulfillment","settings"] as const).map(tab=>({key:tab,label:tab==="shopDetails"?sc("presentation"):tab==="settings"?d(tab):t(tab),disabled:busy}))} active={shopTab as "shopDetails"|"fulfillment"|"settings"} onNavigate={async tab=>{if(!await leaveWork())return;setEditorDirty(false);setProductDirty(false);setShopTab(tab);setProduct(null);setEditor(null);setPreview(null);setPlan(null);if(tab==="fulfillment"&&store.status==="active")setEditor({kind:"fulfillment",revision:store.revision,fields:{...fieldsOf(store,["fulfillment_mode","area","commune","quartier","address","landmark","delivery_fee_type","delivery_fee","delivery_currency","delivery_areas","preparation_estimate","delivery_estimate"]),consent:store.public_address_confirmed?"yes":"no"}});}}/></section>}

      {!editor&&shopTab==="shopDetails"&&<section className="ws-information"><header><h3>{sc("description")}</h3><button className="seller-primary" disabled={store.status!=="active"} onClick={()=>void openEditor("store")}>{sc("editPresentation")}</button></header>{store.description?.trim()&&<p className="ws-description-text">{store.description}</p>}
        {hasPhysicalStore(store)&&store.opening_hours?.trim()&&<><h4>{boutiquePublicationCopy[locale].openingHours}</h4><p className="ws-description-text">{store.opening_hours}</p></>}
        {store.return_exchange_terms?.trim()&&<><h4>{boutiquePublicationCopy[locale].returnTerms}</h4><p className="ws-description-text">{store.return_exchange_terms}</p></>}
        {store.status==="active"&&store.selling_mode!=="individual"&&<BoutiqueCompletionNotice key={store.public_ref} locale={locale}
          missing={boutiqueCompletion(store)} checklist={store.presentation??undefined}
          privateDraft={store.presentation?.required_for_publication===true&&store.visible==="false"} busy={busy}
          onPublish={()=>void lifecycle("show",store,storePath)}/>}
      </section>}
      {!editor&&shopTab==="shopDetails"&&<section className="ws-information ws-shop-cover" aria-labelledby="shop-cover-title">
        <h3 id="shop-cover-title">{boutiquePublicationCopy[locale].cover}</h3>
        <p>{boutiquePublicationCopy[locale].coverHelp}</p>
        {typeof store.cover_image_url==="string"&&store.cover_image_url&&<Image unoptimized src={store.cover_image_url} alt="" width={640} height={220}/>}
        <div className="wz-actions">
          <input ref={coverPhotoInput} className="wz-visually-hidden" tabIndex={-1} aria-label={boutiquePublicationCopy[locale].cover}
            type="file" accept="image/jpeg,image/png,image/webp" disabled={busy||store.status!=="active"}
            onChange={event=>{void shopPhoto("cover",event.target.files?.[0]);event.target.value="";}}/>
          <button type="button" disabled={busy||store.status!=="active"} onClick={()=>coverPhotoInput.current?.click()}>
            {store.cover_image_url?sc("replacePhoto"):sc("choosePhoto")}
          </button>
          {!!store.cover_image_url&&<button type="button" disabled={busy||store.status!=="active"}
            onClick={()=>void shopPhoto("cover",undefined,true)}>{t("remove")}</button>}
        </div>
        <small>{sc("photoHint")}</small>
      </section>}
      {!editor&&["shopDetails","fulfillment"].includes(shopTab)&&<section className="ws-information"><header><h3><ShopIcon name={shopTab==="shopDetails"?"shop":"truck"}/>{shopTab==="shopDetails"?sc("practical"):t("fulfillment")}</h3>{shopTab!=="shopDetails"&&<button disabled={store.status!=="active"} onClick={()=>void openEditor(shopTab==="shopDetails"?"store":"fulfillment")}>{t("edit")}</button>}</header><dl className="ws-facts">{(shopTab==="shopDetails"?shopFields.filter(key=>!["name","category","description"].includes(key)&&!!store[key]):["fulfillment_mode","preparation_estimate","delivery_estimate","area","commune","quartier","address","landmark","delivery_fee_type","delivery_fee","delivery_currency","delivery_areas"].filter(key=>store.fulfillment_mode==="pickup"?!["delivery_estimate","delivery_fee_type","delivery_fee","delivery_currency","delivery_areas"].includes(key):store.fulfillment_mode==="delivery"?!["area","commune","quartier","address","landmark"].includes(key):true)).map(key=><div className={key==="description"?"ws-description":undefined} key={key}><dt>{t(key==="fulfillment_mode"?"fulfillment":key)}</dt><dd>{key==="category"?(categories.find(c=>c.code===store.category)?.labels[locale]??store.category):["store_type","fulfillment_mode","delivery_fee_type"].includes(key)?(store[key]?t(String(store[key])):"—"):Array.isArray(store[key])?(store[key] as string[]).join(", "):String(store[key]??"—")}</dd></div>)}</dl></section>}
      {shopTab==="settings"&&<><section><h3><ShopIcon name="eye"/>{sc("visibility")}</h3>{store.presentation?.required_for_publication&&store.visible==="false"&&<p>{boutiquePublicationCopy[locale].private}</p>}<div className="ws-visibility">{["active","hidden","archived"].map(state=><button key={state} aria-pressed={shopState(store.status,store.visible)===state} disabled={busy||!canChangeShopVisibility(store.status)||shopState(store.status,store.visible)===state||(state==="active"&&(store.status!=="active"||(store.presentation?.required_for_publication&&store.presentation.missing_required.length>0)))} onClick={()=>void lifecycle(state==="archived"?"archive":store.status!=="active"?"restore":state==="active"?"show":"hide",store,storePath)}><ShopIcon name={state==="active"?"eye":state==="hidden"?"hidden":"archive"}/><strong>{t(state)}</strong><small>{sc(state==="active"?"activeHelp":state==="hidden"?"hiddenHelp":"archiveHelp")}</small></button>)}</div>{canChangeShopVisibility(store.status)&&store.status!=="active"&&<p>{d("restoreHelp")}</p>}<details><summary>{sc("sharing")}</summary><WenzeShareShop key={store.public_ref} storeRef={store.public_ref} locale={locale}/>{canGovern&&button("shops",async()=>{if(!await leaveWork())return;setStore(null);setProduct(null);setEditor(null);setPlan(null);setView("catalog");})}</details></section></>}



      {shopTab==="products"&&!editor&&(!product||createdRef!==product.public_ref)&&(!product ? <section className="wp-catalog"><p>{pc("intro")}</p><div className="wz-actions wp-catalog-actions">{store.status === "active" && store.catalog_ready && <button className="seller-primary" disabled={busy} onClick={()=>void run(()=>openEditor("quick"))}>{pc("add")}</button>}<button type="button" disabled={busy} onClick={()=>void navigate("imports")}>{sellerText(locale,"imports")}</button></div><div className="wp-catalog-toolbar"><ManagementSearchField label={t("search")} clearLabel={{fr:"Effacer",en:"Clear",ln:"Longola",sw:"Futa"}[locale]} value={search} onChange={setSearch} onClear={()=>setSearch("")} onSubmit={()=>void run(()=>loadProducts(store,0,filter,search))}/><details className="wp-catalog-filter"><summary aria-label={t("status")} title={t("status")}><ShopIcon name="slidersHorizontal"/></summary><label>{t("status")}<select value={filter} onChange={event=>{setFilter(event.target.value);event.target.closest("details")?.removeAttribute("open");}}>{["active", "hidden", "archived", "all"].map(value => <option key={value} value={value}>{t(value)}</option>)}</select></label></details></div><p className="wp-catalog-count" role="status">{!busy&&!error&&total>0&&`${new Intl.NumberFormat(locale).format(total)} ${total===1?{fr:"produit",en:"product",ln:"eloko",sw:"bidhaa"}[locale]:{fr:"produits",en:"products",ln:"biloko",sw:"bidhaa"}[locale]}`}</p>{!busy&&!error&&!total&&<div className="wp-empty"><h3>{pc(search||filter!=="active"?"noMatch":"empty")}</h3>{!search&&filter==="active"&&<p>{pc("emptyHelp")}</p>}</div>}{labelSelection.length>0&&<div className="wz-actions"><button onClick={()=>setBatchLabels(!batchLabels)}>{posText(locale,"labels")} ({labelSelection.length})</button></div>}{batchLabels&&labelSelection.length>0&&<WenzeProductLabels key={labelSelection.join(",")} storeRef={store.public_ref} locale={locale} productRefs={labelSelection}/>}<div className="wz-table wz-product-list"><table><thead><tr><th>{posText(locale,"labelSelect")}</th><th>{t("name")}</th><th>{t("price")}</th><th>{t("status")}</th><th>{t("available")}</th><th>{t("manage")}</th></tr></thead><tbody>{products.map(row => <tr key={row.public_ref}><td><input type="checkbox" aria-label={`${posText(locale,"labelSelect")}: ${row.name}`} checked={labelSelection.includes(row.public_ref)} onChange={event=>{setBatchLabels(false);setLabelSelection(old=>event.target.checked?[...old,row.public_ref]:old.filter(ref=>ref!==row.public_ref));}}/></td><td className="wz-product-name">{row.photos?.[0]?.url?<Image unoptimized src={row.photos[0].url} alt="" width={56} height={70}/>:<span className="wz-photo-fallback">{row.name.slice(0,1)}</span>}<span><strong>{row.name}</strong><small>{productCategories.find(c=>c.code===row.category)?.labels[locale]??categories.find(c=>c.code===row.category)?.labels[locale]}</small></span></td><td data-label={t("price")}>{new Intl.NumberFormat(locale).format(Number(row.price))} {row.currency}</td><td data-label={t("status")}><span className="wp-publication" data-state={row.status!=="active"?"archived":row.visible==="true"?"active":"hidden"}>{t(row.status !== "active" ? "archived" : row.visible === "true" ? "active" : "hidden")}</span></td><td data-label={t("available")}><span className="wp-stock-dot" data-state={row.available_stock===0?"out":row.available_stock==null?"unknown":"available"}>{row.available_stock ?? t("untracked")}</span></td><td><button onClick={()=>void run(()=>manageProduct(row))}>{t("manage")}</button></td></tr>)}</tbody></table></div><div className="wz-actions" hidden={total<=20}><button disabled={busy || offset === 0} onClick={() => void run(() => loadProducts(store, Math.max(0, offset - 20)))}>{t("previous")}</button><span>{Math.min(total, offset + 1)}–{Math.min(total, offset + 20)} / {total}</span><button disabled={busy || offset + 20 >= total} onClick={() => void run(() => loadProducts(store, offset + 20))}>{t("next")}</button></div></section> : null)}
    </>}
    {store&&shopTab==="settings"&&<WenzePaymentPreferences key={store.public_ref} path={storePath} locale={locale} request={request} onRevision={revision=>{
      const ticket=generation.current,reference=store.public_ref;
      setStore(old=>old?.public_ref===reference?{...old,revision}:old);
      if(!store.presentation)return;
      void request(storePath).then(value=>{
        const fresh=value as Item;
        if(ticket===generation.current&&fresh.public_ref===reference)
          setStore(old=>old?.public_ref===reference&&old.revision<=fresh.revision?fresh:old);
      }).catch(()=>{if(ticket===generation.current)setError("unavailable");});
    }}/>}
    {store&&shopTab==="settings"&&<WenzeShopTrust status={store.status} locale={locale}/>}
    {plan && <section className="wz-account-access"><h2><ShopIcon name="chart"/>{d("accountAccess")}</h2>{plan.source==="personal_pilot"?<p>{d("testingAccess")}</p>:<p>{t(plan.plan)}{plan.expires_at&&` · ${t("expires")}: ${new Date(plan.expires_at).toLocaleDateString(locale)}`}</p>}<label>{t("products")} · {plan.active_products} / {plan.active_product_limit}{shopUsage(plan.active_products,plan.active_product_limit)!==null&&<><progress max={100} value={shopUsage(plan.active_products,plan.active_product_limit)??0}/><span className="ws-usage-number">{new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(shopUsage(plan.active_products,plan.active_product_limit)??0)}%</span></>}</label>{plan.plan==="free"&&<p>{t("allowance")}: {plan.free_import_used} / {plan.free_import_allowance}</p>}</section>}
    {preview&&<WenzeProductShare locale={locale} data={preview} visible={store?.status==="active"&&store?.visible==="true"&&(!product||(product.status==="active"&&product.visible==="true"))} onClose={()=>setPreview(null)}/>}
    {editor && !["quick","detailed"].includes(editor.kind) && <section className="wz-editor"><h2 ref={editorHeading} tabIndex={-1} style={{scrollMarginTop:100}}>{editor.kind==="conversion"?e.choices:editor.kind==="product"?e.edit:t(editor.kind === "createStore" ? "create" : editor.kind === "store" || editor.kind === "product" ? "edit" : editor.kind)}</h2>{editor.latest && <aside><h3>{t("current")}</h3><p>{editor.latest.name} · {editor.latest.price} {editor.latest.currency}</p><p>{editor.latest.description}</p></aside>}{editor.stale && <label><input type="checkbox" onChange={event => setEditor(old => old ? { ...old, stale: !event.target.checked } : null)} />{t("confirmFresh")}</label>}<form id={editorFormId} onChange={()=>setEditorDirty(true)} onSubmit={save}><div className={editor.kind==="fulfillment"?"ws-fulfillment-layout":"wz-fields"}>
      {editor.kind === "store" && shopFields.map(key=>key==="description"?<div key={key}>
        <label>{t(key)}<textarea maxLength={4000} aria-describedby="shop-description-help" value={editor.fields[key]??""}
          onChange={event=>change(key,event.target.value)}/></label>
        <p id="shop-description-help" className="ws-description-help">{boutiquePresentationCopy[locale].description}</p>
      </div>:input(key,key==="store_type"?["online_only","online_and_physical"]:undefined,["name","city"].includes(key)))}
      {editor.kind==="store"&&([
        {key:"opening_hours",label:boutiquePublicationCopy[locale].openingHours,help:boutiquePublicationCopy[locale].openingHelp,maxLength:500,
          applicable:(editor.fields.store_type||store?.store_type)==="online_and_physical"},
        {key:"return_exchange_terms",label:boutiquePublicationCopy[locale].returnTerms,help:boutiquePublicationCopy[locale].returnHelp,maxLength:1000,applicable:true},
      ] as const).filter(field=>field.applicable).map(({key,label,help,maxLength})=><div key={key}>
        <label>{label}<textarea maxLength={maxLength} aria-describedby={key+"-help"} value={editor.fields[key]??store?.[key]??""}
          onChange={event=>change(key,event.target.value)}/></label>
        <p id={key+"-help"} className="ws-description-help">{help}</p>
      </div>)}
      {["product", "duplicate"].includes(editor.kind) && <>{input("name", undefined, true)}{input("price", undefined, true)}{input("currency", currencies, true)}</>}
      {editor.kind==="product"&&categoryFields()}
      {editor.kind==="product" && <><WenzeCategoryGuidance category={editor.fields.category ?? ""} locale={locale}/>{input("condition", ["new", "like_new", "used", "other", "unspecified"])}{input("description")}{input("price_negotiable", ["no", "yes"])}</>}
      {editor.kind === "fulfillment" && <><div className="ws-fulfillment-form"><fieldset className="ws-modes"><legend>{sc("receive")}</legend>{["pickup","delivery","pickup_and_delivery"].map(mode=><label key={mode}><input type="radio" name="fulfillment_mode" required checked={editor.fields.fulfillment_mode===mode} onChange={()=>change("fulfillment_mode",mode)}/><ShopIcon name={mode==="pickup"?"shop":"truck"}/>{t(mode)}</label>)}</fieldset><section className="ws-form-group" data-tone="amber"><h3><ShopIcon name="clock"/>{sc("timing")}</h3><div className="wz-fields">{input("preparation_estimate",undefined,false,sc("prepExample"))}{editor.fields.fulfillment_mode !== "pickup" && input("delivery_estimate",undefined,false,sc("deliveryExample"))}</div></section>{editor.fields.fulfillment_mode !== "delivery" && <section className="ws-form-group" data-tone="blue"><h3><ShopIcon name="pin"/>{sc("location")}</h3><div className="wz-fields">{store?.city?.trim().toLowerCase()==="kinshasa"?<>
        <label>{t("commune")}<select value={editor.fields.commune} onChange={ev=>{const commune=ev.target.value;change("commune",commune);if(!quartiersFor(commune).includes(editor.fields.quartier))change("quartier","");}}><option value="">—</option>{Array.from(new Set([...communes,editor.fields.commune].filter(Boolean))).map(name=><option key={name}>{name}</option>)}</select></label>
        <RegistrationQuartier key={editor.fields.commune} required={!!editor.fields.commune && editor.fields.commune!==store.commune} locale={locale} commune={editor.fields.commune} value={editor.fields.quartier} onChange={v=>change("quartier",v)}/>
      </>:["area","commune","quartier"].map(key=>input(key))}<p>{t("publicWarning")}</p>{input("address", undefined, true)}{input("landmark")}<label className="ws-consent"><input type="checkbox" checked={editor.fields.consent === "yes"} onChange={event => change("consent", event.target.checked ? "yes" : "no")} />{t("consent")}</label></div></section>}{editor.fields.fulfillment_mode !== "pickup" && <section className="ws-form-group" data-tone="purple"><h3><ShopIcon name="truck"/>{sc("fees")}</h3><div className="wz-fields">{input("delivery_fee_type", ["free", "fixed"], true)}{editor.fields.delivery_fee_type === "fixed" && <>{input("delivery_fee", undefined, true, undefined, sc("amount"))}{input("delivery_currency", currencies, true, undefined, t("currency"))}</>}{store?.city?.trim().toLowerCase()==="kinshasa"?<DeliveryZones value={editor.fields.delivery_areas} options={communes} locale={locale} remove={t("remove")} change={v=>{change("delivery_areas",v);setEditorDirty(true);}}/>:input("delivery_areas")}</div></section>}</div>
      <FulfillmentPreview title={sc("customerPreview")}><p>{editor.fields.preparation_estimate}</p>
      {editor.fields.fulfillment_mode!=="delivery"&&<><h4>{t("pickup")}</h4><p>{editor.fields.consent==="yes"?[editor.fields.address,editor.fields.landmark].filter(Boolean).join(" · "):sc("noAddress")}</p></>}
      {editor.fields.fulfillment_mode!=="pickup"&&<><h4>{t("delivery")}</h4><p>{editor.fields.delivery_estimate}</p><p>{editor.fields.delivery_fee_type==="fixed"?[editor.fields.delivery_fee,editor.fields.delivery_currency].join(" "):editor.fields.delivery_fee_type?t(editor.fields.delivery_fee_type):""}</p><p>{deliveryZones(editor.fields.delivery_areas).join(", ")}</p></>}</FulfillmentPreview></>}

      {editor.kind === "duplicate" && input("stock_policy", ["zero", "untracked", "copy_available"], true)}
      {editor.kind === "conversion" && input("mode", ["single", "variants"], true)}
      {(editor.kind === "detailed" || editor.kind === "conversion") && <>{(editor.fields.mode==="single"||(editor.kind==="detailed"&&!editor.fields.variant_type))&&input("available_quantity")}{(editor.kind === "detailed" || editor.fields.mode === "variants") && <WenzeChoiceEditor locale={locale} category={editor.fields.category??product?.category??""} rows={editor.allocations??[]} available={editor.kind==="conversion"?editor.review?.available_stock:undefined} onChange={(rows,kind)=>{setEditorDirty(true);setEditor(old=>old?{...old,allocations:rows,fields:{...old.fields,variant_type:rows.length?(kind??old.fields.variant_type??"option"):""}}:old);}}/>}</>}
    </div><div className="wz-actions wz-save-bar"><span role="status">{busy?u("saving"):editorDirty?u("unsaved"):notice}</span><button disabled={busy || editor.stale || ((editor.kind==="conversion"&&editor.fields.mode==="variants"||editor.kind==="detailed"&&!!editor.fields.variant_type)&&!!choiceError(editor.allocations??[],editor.kind==="conversion"?editor.review?.available_stock:undefined)) || (["quick", "detailed"].includes(editor.kind) && !editor.uploads?.length)}>{t(editor.review ? "confirm" : "save")}</button>{button("cancel", async () => {if(await leaveWork()){setEditor(null);setEditorDirty(false);}})}</div></form></section>}
  </>)}</div></div></main>;
}
