import {OrganizationPage} from "../app/components/shida/organization-page";
import { basicText } from "../app/lib/restaurant-basic-copy";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { getRestaurantActions, getRestaurantMenu, getRestaurantReviews, getRestaurants, parseBusiness, parseMenuItem, parseRestaurant, restaurantQuery } from "../app/services/shida/restaurants-client";
import { RestaurantDetailPage, RestaurantHours, RestaurantListPage, RestaurantMenu, RestaurantPrice, restaurantMetadata } from "../app/components/shida/restaurants";
import { restaurantReturn, restaurantLocales, restaurantCopy } from "../app/lib/restaurant-i18n";
import { actions, business, category, collection, dated, hours, menu, monetary, restaurant, unit, unknown } from "./fixtures/restaurants.mjs";
import { RestaurantRetry } from "../app/components/shida/restaurant-retry";
import { restaurantReviewCopy } from "../app/lib/restaurant-review-copy";

vi.mock("next/navigation", async (original) => ({ ...await original<typeof import("next/navigation")>(), useRouter: () => ({ refresh: vi.fn() }) }));

afterEach(() => vi.unstubAllGlobals());
function mockApi(overrides: Record<string, unknown> = {}) {
  const fetcher = vi.fn(async (url: string) => {
    const path = new URL(url).pathname;
    const payload = path in overrides ? overrides[path] : path.includes("entity-actions") ? actions : path.includes("businesses") ? business : path.endsWith("/menu") ? menu : path.endsWith("/restaurants") ? { ...collection([restaurant]), service_mode_options: ["Sur place"] } : restaurant;
    return payload instanceof Response ? payload : new Response(JSON.stringify(payload), { status: 200 });
  }); vi.stubGlobal("fetch", fetcher); return fetcher;
}
describe("Restaurant released public contract", () => {
  it.each(restaurantLocales)("shows bounded reviews and a truthful empty rating in %s", async locale => {
    mockApi({
      "/api/public/shida/restaurants/RST-TEST1": {...restaurant, review_summary:{available:true,average:null,count:0}},
      "/api/public/shida/restaurants/RST-TEST1/reviews": {items:[],total:0,page:1,page_size:5},
    });
    const html=renderToStaticMarkup(await RestaurantDetailPage({locale,id:"RST-TEST1"}));
    expect(html).toContain(restaurantReviewCopy[locale].noReviews);
    expect(html).not.toContain('0 ★');
    const fetched=await getRestaurantReviews('RST-TEST1');
    expect(fetched.total).toBe(0);
  });
  it("renders one verified review without private order details", async () => {
    mockApi({
      "/api/public/shida/restaurants/RST-TEST1": {...restaurant,review_summary:{available:true,average:4.5,count:2}},
      "/api/public/shida/restaurants/RST-TEST1/reviews": {items:[{review_ref:'RVW_TEST',rating:5,comment:'Good food',seller_response:'Thank you',reviewer:'SHIDA customer',verified_experience:true,created_at:'2026-10-08T00:00:00Z',order_ref:'PRIVATE_ORDER',phone:'PRIVATE_PHONE'}],total:2,page:1,page_size:5},
    });
    const html=renderToStaticMarkup(await RestaurantDetailPage({locale:'en',id:'RST-TEST1'}));
    expect(html).toContain('4.5 ★');expect(html).toContain('Verified SHIDA order');expect(html).toContain('Thank you');
    expect(html).not.toContain('PRIVATE_ORDER');expect(html).not.toContain('PRIVATE_PHONE');
  });
  it.each(restaurantLocales)("renders explicit flexible amounts without inventing fixed choices in %s", locale => {
    const item=parseMenuItem({...monetary,amount_mode:'flexible',minimum_amount:'500.00',amount_step:'100.00',allowed_amounts:[]});
    const html=renderToStaticMarkup(<RestaurantPrice item={item} locale={locale}/>);
    expect(html).toContain(basicText(locale,'flexibleFrom'));
    expect(html).toContain('500 CDF');expect(html).toContain('100 CDF');
    expect(html).not.toContain(restaurantCopy[locale].amounts);
    expect(html).not.toContain('AMOUNT_PRICED');
  });
  it.each(restaurantLocales)("keeps the shared header and truthful unpublished menu in %s", async locale => {
    mockApi({ "/api/public/shida/restaurants/RST-TEST1/menu": { ...menu, ...collection([]) }, "/api/public/shida/restaurants/RST-TEST1": { ...restaurant, owning_business: null } });
    const html = renderToStaticMarkup(await RestaurantDetailPage({ locale, id: "RST-TEST1", menuOnly: true }));
    expect(html).not.toContain("restaurant-header-art"); expect(html).toContain("restaurant-hours");
    expect(html).toContain("restaurant-menu-empty"); expect(html).not.toContain("restaurant-pagination");
    expect(html).not.toContain(restaurantCopy[locale].noBusiness); expect(html).not.toContain("Lingála"); expect(html).not.toContain("restaurant-languages");
  });
  it("discovery separates collection and dish search failures and distinguishes unavailable menus", async () => {
    const fetcher = mockApi({ "/api/public/shida/restaurants": { ...collection([
      { ...restaurant, menu_summary: { available_count: 0, sold_out_count: 0, temporarily_unavailable_count: 0 } },
      { ...restaurant, public_ref: "RST-SECOND", menu_summary: { available_count: 0, sold_out_count: 2, temporarily_unavailable_count: 0 } },
    ]), service_mode_options: [] } });
    const html = renderToStaticMarkup(await RestaurantListPage({ locale: "fr", search: { name: "Exact", dish: "pondu", area: "Gombe", food_type: "catering", service_mode: "Sur place" } }));
    expect(fetcher).toHaveBeenCalledTimes(2); expect(html).toContain("Pas encore de menu publié"); expect(html).toContain("Éléments du menu indisponibles actuellement");
    expect(html).toContain("Horaires à confirmer"); expect(html).toContain('name="dish" value="pondu"'); expect(html).toContain('value="catering"'); expect(html).not.toContain("PRIVATE_");
  });
  it("retries the current document without dropping menu page or exposing a legacy slug", async () => {
    const reload = vi.fn();
    vi.stubGlobal("window", { location: { reload } });
    RestaurantRetry({ label: "Retry" }).props.onClick();
    expect(reload).toHaveBeenCalledExactlyOnceWith();
    mockApi({ "/api/public/shida/restaurants/private-legacy-slug": new Response("unavailable", { status: 503 }) });
    const html = renderToStaticMarkup(await RestaurantDetailPage({ locale: "en", id: "private-legacy-slug", search: { page: "3", back: "city=Kinshasa&page=2" } }));
    expect(html).toContain('type="button"');
    expect(html).toContain("Try again");
    expect(html).not.toContain("private-legacy-slug");
  });
  it("names photo-less discovery links with their actual establishment", async () => {
    mockApi();
    const html = renderToStaticMarkup(await RestaurantListPage({ locale: "en" }));
    expect(html).toContain('aria-label="View establishment: Test Malewa"');
    expect(html).not.toContain("Photo unavailable"); expect(html).toContain("restaurant-photo-illustration");
  });
  it("preserves results context when following a Business Restaurant activity", async () => {
    mockApi();
    const html = renderToStaticMarkup(await OrganizationPage({ locale: "sw", reference: "BUS-TEST1", search: { back: "city=Kinshasa&page=2" } }));
    expect(html).toContain('/sw/shida/restaurants/RST-TEST1?back=city%3DKinshasa%26page%3D2');
  });
  it('shows a published Organization introduction without private contacts',async()=>{
    const publicBusiness={...business,city:'Kinshasa',area:'Gombe',description:'We recruit locally.',verification_status:'verified',profile_image:null,employer_ref:'EMP_followable',private_email:'PRIVATE_RECRUITER_SENTINEL'};
    mockApi({'/api/public/shida/businesses/BUS-TEST1':publicBusiness});
    const html=renderToStaticMarkup(await OrganizationPage({locale:'fr',reference:'BUS-TEST1'}));
    expect(html).toContain('We recruit locally.');
    expect(html).toContain('Organisation vérifiée');
    expect(html).toContain('Suivre l’organisation');
    expect(parseBusiness(publicBusiness).employer_ref).toBe('EMP_followable');
    expect(parseBusiness({...publicBusiness,employer_ref:'https://example.invalid/unsafe'}).employer_ref).toBeNull();
    expect(html).not.toContain('PRIVATE_RECRUITER_SENTINEL');
    expect(JSON.stringify(parseBusiness(publicBusiness))).not.toContain('PRIVATE_RECRUITER_SENTINEL');
  });
  it('renders only explicitly published Organization contacts and safe links',async()=>{
    const publicBusiness={...business,public_email:'contact@example.org',public_phone:'+243 812 345 678',
      website_url:'https://example.org/',linkedin_url:'https://www.linkedin.com/company/example',
      facebook_url:'https://evil.example/facebook.com',instagram_url:'javascript:alert(1)',
      other_url:'https://example.org/about',private_email:'PRIVATE_RECRUITER_SENTINEL'};
    mockApi({'/api/public/shida/businesses/BUS-TEST1':publicBusiness});
    const html=renderToStaticMarkup(await OrganizationPage({locale:'fr',reference:'BUS-TEST1'}));
    expect(html).toContain('mailto:contact@example.org');
    expect(html).toContain('tel:+243812345678');
    expect(html).toContain('https://www.linkedin.com/company/example');
    expect(html).not.toContain('evil.example');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('PRIVATE_RECRUITER_SENTINEL');
    expect(JSON.stringify(parseBusiness(publicBusiness))).not.toContain('PRIVATE_RECRUITER_SENTINEL');
  });
  it("allowlists fields and honors public location consent", () => {
    expect(JSON.stringify(parseRestaurant(restaurant))).not.toContain("PRIVATE_");
    expect(parseRestaurant({ ...restaurant, location: { ...restaurant.location, address_visibility: "public", address: "Public venue", landmark: null } }).location).toContain("Public venue");
    expect(JSON.stringify(parseBusiness(business))).not.toContain("PRIVATE_");
    expect(parseRestaurant({ ...restaurant, owning_business: null }).owning_business).toBeNull();
  });
  it("only forwards supported bounded filters and pagination", async () => {
    const fetcher = mockApi(); await getRestaurants("ln", { city: "Kinshasa", dish: "pondu", open_now: "true", page: "2", cuisine: "invented", private: "secret" });
    expect(fetcher.mock.calls[0][0]).toContain("language=ln");
    expect(fetcher.mock.calls[0][0]).toContain("page=2");
    expect(fetcher.mock.calls[0][0]).not.toMatch(/cuisine|secret/);
    expect(restaurantQuery({ page: "-1", query: "x".repeat(300) }).get("query")).toHaveLength(200);
    expect(restaurantReturn({ back: "https://evil.test/?secret=yes&city=Gombe&page=2" })).toBe("city=Gombe&page=2");
  });
  it("keeps every Restaurant fetch out of shared caches", async () => {
    const fetcher = mockApi(); await getRestaurants("en", {}); await getRestaurantMenu("en", "RST-TEST1"); await getRestaurantActions("en", "RST-TEST1");
    for (const call of fetcher.mock.calls as unknown as [string, RequestInit][]) expect(call[1].cache).toBe("no-store");
  });
  it("uses exact actions, rejects mismatched targets and unsafe URLs", async () => {
    mockApi(); expect((await getRestaurantActions("fr", "RST-TEST1")).follow).toBe(actions.follow_url);
    mockApi({ "/api/public/shida/entity-actions/restaurant/RST-TEST1": { ...actions, public_ref: "RST-OTHER" } });
    await expect(getRestaurantActions("en", "RST-TEST1")).rejects.toMatchObject({ kind: "malformed" });
    mockApi({ "/api/public/shida/entity-actions/restaurant/RST-TEST1": { ...actions, save_url: "https://evil.test/go/TEST", link_destination_available: false } });
    expect(await getRestaurantActions("en", "RST-TEST1")).toMatchObject({ save: null, share: null, menu: actions.menu_share_url });
    mockApi({ "/api/public/shida/entity-actions/restaurant/RST-TEST1": { ...actions, menu_share_url: "https://evil.test/go/TEST", link_destination_available: false } });
    expect((await getRestaurantActions("en", "RST-TEST1")).menu).toBeNull();
  });
  it("rejects hidden or expired records and cross-establishment menu payloads", async () => {
    expect(() => parseMenuItem({ ...unit, visible: false })).toThrow();
    expect(() => parseMenuItem({ ...unit, category: { ...category, visible: false } })).toThrow();
    expect(() => parseMenuItem({ ...dated, dated_offering: { ...dated.dated_offering, state: "expired" } })).toThrow();
    mockApi({ "/api/public/shida/restaurants/RST-TEST1/menu": { ...menu, items: [{ ...unit, establishment_ref: "RST-OTHER" }] } });
    await expect(getRestaurantMenu("en", "RST-TEST1")).rejects.toThrow();
  });
  it("renders unit prices, configured amounts, unknown prices, components and current dated states distinctly", () => {
    expect(renderToStaticMarkup(<RestaurantPrice item={parseMenuItem(unit)} locale="en"/>)).toContain("5 USD");
    const html = renderToStaticMarkup(<RestaurantMenu items={[monetary, unknown, dated].map(parseMenuItem)} locale="en"/>);
    expect(html).toContain("Available monetary amounts"); expect(html).toContain("1\u202f000 CDF"); expect(html).toContain("Minimum amount"); expect(html).toContain("Price not specified"); expect(html).toContain("Sold out"); expect(html).not.toContain("Component"); expect(html).toContain("Current dated offering");
    expect(html).not.toMatch(/Add to cart|Order now|rating/);
  });
  it("renders backend status without using browser time", () => {
    const data = parseRestaurant({ ...restaurant, hours: { ...hours, status: "closed", basis: "exceptional_closure", schedule: { windows: [{ weekday: 0, start: "08:00", end: "22:00" }] }, exceptional_closures: [{ starts_at: "2026-09-09T00:00:00Z", ends_at: "2026-09-10T00:00:00Z" }] } });
    const html = renderToStaticMarkup(<RestaurantHours locale="en" hours={data.hours}/>);
    expect(html).toContain("Closed"); expect(html).toContain("Monday"); expect(html).toContain("Exceptional closures");
  });
  it("groups consecutive days that share the same opening windows", () => {
    const data = parseRestaurant({ ...restaurant, hours: { ...hours, schedule: { windows: [0, 1, 2, 3, 4].map(weekday => ({ weekday, start: "09:00", end: "18:00" })) }, exceptional_closures: [] } });
    const html = renderToStaticMarkup(<RestaurantHours locale="en" hours={data.hours}/>);
    expect(html).toContain("<dt>Monday–Friday</dt><dd><span>09:00–18:00</span></dd>");
    expect(html).toContain("<dt>Saturday–Sunday</dt><dd><span>Closed</span></dd>");
  });
  it("preserves filtered result position and renders only supported actions", async () => {
    mockApi(); const html = renderToStaticMarkup(await RestaurantDetailPage({ locale: "en", id: "RST-TEST1", search: { back: "city=Kinshasa&page=2" } }));
    expect(html).toContain("city=Kinshasa&amp;page=2#restaurant-RST-TEST1"); expect(html).toContain("/shida/organisations/BUS-TEST1");
    expect(html).toContain("select Report"); expect(html).toContain('rel="noopener noreferrer"'); expect(html).not.toContain("PRIVATE_");
  });
  it("uses generic failures and 404 for withdrawn detail/menu/Business", async () => {
    mockApi({ "/api/public/shida/restaurants/RST-TEST1/menu": new Response("private suspension reason", { status: 404 }) });
    await expect(RestaurantDetailPage({ locale: "en", id: "RST-TEST1" })).rejects.toMatchObject({ digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
    mockApi({ "/api/public/shida/businesses/BUS-TEST1": new Response("private reason", { status: 404 }) });
    await expect(OrganizationPage({ locale: "en", reference: "BUS-TEST1" })).rejects.toMatchObject({ digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
    mockApi({ "/api/public/shida/restaurants": new Response("private failure", { status: 500 }) });
    const html = renderToStaticMarkup(await RestaurantListPage({ locale: "en" })); expect(html).toContain("temporarily unavailable"); expect(html).not.toContain("private failure");
  });
  it.each(restaurantLocales)("supports %s routes, localized empty states and static privacy-safe metadata", async (locale) => {
    mockApi({ "/api/public/shida/restaurants": { ...collection([]), service_mode_options: [] } });
    const html = renderToStaticMarkup(await RestaurantListPage({ locale })); expect(html).toContain(restaurantCopy[locale].empty); expect(html).toContain(`lang="${locale}"`);
    expect(JSON.stringify(restaurantMetadata(locale, "/RST-TEST1"))).not.toContain("PRIVATE_");
  });
});
