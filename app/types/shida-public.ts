import type { OrganizationProfileFields } from "../lib/organization-profile-fields";
import type {SharedPublicProfile} from "../lib/shared-public-profile";
export type PublicCollection<T> = {
  items: T[];
  count: number;
};

export const serviceCategories = [
  "beauty_wellness", "home_housing", "repair_maintenance", "education_training",
  "photo_video", "professional_services", "cleaning",
] as const;

export type ServiceCategory = (typeof serviceCategories)[number];
export type ServiceSearch = {
  mode?: string;
  query?: string; city?: string; area?: string; commune?: string; category?: string;
  location_type?: string; min_rating?: number; page?: number; page_size?: number;
};
export type ServiceLocation = {
  country_code: string | null; city: string | null; area: string | null;
  commune: string | null; quartier: string | null; address_visibility: "public" | "private";
  address: string | null; landmark: string | null;
};
export type ServiceRating = { average_rating: number | null; rating_count: number };
export type ServiceProviderSummary = { public_ref: string; slug: string; name: string; profile_image: PublicImage | null };
export type ServiceOffering = { public_ref: string; name: string; duration_minutes: number | null; price: string | null; currency: string | null; description: string | null; booking_url: string | null };
export type CustomerBranch = {branch_ref:string;name:string;broad_area:string;booking_url:string|null};
export type PublicServiceSummary = {
  offer_terms?:import("../lib/service-catalog").OfferTerms; intake_paused?:boolean;
  requests_enabled?: boolean;
  customer_branches?:CustomerBranch[]; branch_coverage_specified?:boolean;
  public_ref: string; slug: string; provider: ServiceProviderSummary; service_name: string;
  category: string; short_description: string | null; duration_minutes: number | null;
  starting_price: ServiceOffering | null; location: ServiceLocation; location_type: string | null;
  external_intervention_available: boolean; availability_mode: "time_slots" | "flexible";
  rating: ServiceRating; image_preview: PublicImage | null; public_detail_url: string; booking_url: string | null;
};
export type PublicService = PublicServiceSummary & {
  description: string | null; offerings: ServiceOffering[]; images: PublicImage[];
  social_link: string | null; completion_mode: string | null; availability_endpoint: string;
};
export type PublicServiceProvider = {
  workplace?:Record<string,string>|null;
  bio?: string | null; social_link?: string | null;
  public_ref: string; slug: string; name: string; profile_image: PublicImage | null;
  location: ServiceLocation; categories: string[]; service_count: number; rating: ServiceRating;
  services: PublicServiceSummary[];
};
export type ServiceCollection = PublicCollection<PublicServiceSummary> & { total: number; page: number; page_size: number };
export type ServiceAvailabilitySlot = { professionals?:string[]; date: string; start_time: string; end_time: string; is_available: boolean; booking_url: string | null };
export type ServiceAvailability = {
  professionals?:{key:string;name:string}[];
  appointment_booking?: boolean; timezone?: string|null;
  service_ref: string; offering_ref?: string | null; availability_mode: "time_slots" | "flexible";
  requested_time_requires_provider_confirmation: boolean; from: string | null; to: string | null;
  slots: ServiceAvailabilitySlot[]; booking_url: string | null;
};
export type PublicServiceReview = { rating: number; comment: string; reviewer_display: "verified_customer"; created_at: string | null };
export type ServiceReviewCollection = PublicCollection<PublicServiceReview> & { total: number; page: number; page_size: number };

export type JobSearch = {
  contract?: string;
  category?: string;
  query?: string;
  city?: string;
  area?: string;
  commune?: string;
  view?: "professional" | "individual";
  page?: number;
  page_size?: number;
};

export type PublicJobOfferType = "enterprise" | "individual";
export type JobPromotionDuration = 7 | 14 | 30;
export type PublicJobPromotion = { duration_days: JobPromotionDuration; starts_at: string; ends_at: string };
export type PublicJobSalary = {
  minimum: string | null;
  maximum: string | null;
  currency: string | null;
  period: string | null;
};
export type PublicJobSalaryVisibility = "visible" | "hidden" | "not_provided";
export type PublicJobApplicationMode = "shida" | "redirect" | "email_assisted" | "instructions" | "recruitment_contact" | null;
export type PublicJobApplicationCapability = "shida_application" | "external_redirect" | "external_instructions" | "candidate_contact" | "none";

export type PublicJobEmployerSummary = {
  public_ref: string | null;
  slug: string | null;
  name: string;
  profile_image: PublicImage | null;
  city: string | null;
  area: string | null;
  identity_type: "shida_employer" | "organization_directory" | "individual" | "unknown";
};

export type PublicJobOrigin = "direct" | "external";
export type PublicJobLifecycle = "published" | "active" | "open" | "expired" | "archived" | "closed" | "source_invalid";
export type PublicJobExternalAction = {
  mode: "redirect" | "instructions";
  action: "redirect" | "instructions";
  endpoint: string;
};
export type PublicJobApplication = {
  mode: PublicJobApplicationMode;
  available: boolean;
  capability: PublicJobApplicationCapability;
  apply_url: string | null;
  external_action: PublicJobExternalAction | null;
  methods?: Array<"web" | "whatsapp" | "email" | "external_site">;
};
export type PublicJobExperience = {
  text: string | null;
  minimum_years: number | null;
  requirement_kind: "required" | "preferred" | "approximate" | "not_required" | "unspecified";
};
export type PublicJobRelationships = {
  can_save: boolean;
  save_target_type: "job";
  save_target_ref: string;
  can_share: boolean;
  can_follow_employer: boolean;
  follow_target_type: "organization_directory" | "company" | null;
  follow_target_ref: string | null;
};
export type PublicEntityActions = {
  target_type: string;
  public_ref: string;
  can_save_in_shida: boolean;
  can_follow_in_shida: boolean;
  save_url: string | null;
  follow_url: string | null;
};

export type PublicJobLocation = {
  country_code: string | null;
  city: string | null;
  area: string | null;
  commune: string | null;
  quartier: string | null;
  display: string | null;
};

export type PublicJobSummary = {
  report_url?: string | null;
  public_ref: string;
  slug: string | null;
  title: string;
  offer_type: PublicJobOfferType;
  origin: PublicJobOrigin;
  capabilities: string[];
  professional_category: string | null;
  category: string | null;
  vacancies: number | null;
  contract_type: string | null;
  contract_type_raw: string | null;
  seniority: string | null;
  work_mode: string | null;
  work_mode_raw: string | null;
  work_schedule: string | null;
  application_deadline: string | null;
  employer: PublicJobEmployerSummary;
  location: PublicJobLocation;
  short_summary: string | null;
  summary_preview: string | null;
  description_preview: string | null;
  compensation: string | null;
  salary: PublicJobSalary | null;
  salary_visibility: PublicJobSalaryVisibility;
  published_at: string | null;
  status: PublicJobLifecycle;
  lifecycle_state: PublicJobLifecycle;
  public_url: string;
  application: PublicJobApplication;
  application_mode: PublicJobApplicationMode;
  apply_url: string | null;
  apply_label: string;
  deadline_label: string | null;
  relationship_capabilities: PublicJobRelationships;
  external_application_action: PublicJobExternalAction | null;
  external_verified_label: string | null;
  external_verified: boolean;
  organization_verified_label: string | null;
  organization_verified: boolean;
  application_available: boolean;
};

export type PublicJob = PublicJobSummary & {
  external_requirements?: {
    documents: Partial<Record<"cv" | "cover_letter" | "diploma" | "certificate" | "other", "optional" | "required">>;
    questions: Array<{text: string; required: boolean}>;
    instructions?: string | null;
  };
  travel_requirement?: "required" | "not_required" | null;
  travel_details?: string | null;
  duration_frequency?: string|null;
  optional_experience?: string|null;
  description: string | null;
  description_fallback: string | null;
  workplace_reference: string | null;
  start_date: string | null;
  responsibilities: string | null;
  qualifications: string | null;
  experience: PublicJobExperience;
  education: string | null;
  skills: string | null;
  personal_qualities: string | null;
  languages: string | null;
  benefits: string | null;
  employment_conditions: string | null;
  requirements_document: { available: boolean; url: null };
  public_social_link: string | null;
  external_source: null | {
    explanation: string;
    canonical_url: string | null;
    source_label: string;
    application_mode: "redirect" | "instructions" | "email_assisted" | "recruitment_contact";
    application_instructions: string | null;
    email_assisted_available: boolean;
  };
};

export type PublicJobEmployer = PublicJobEmployerSummary & OrganizationProfileFields & {
  management_status?: "managed" | "shida_created";
  business_ref: string | null;
  public_ref: string;
  description: string | null;
  open_job_count: number;
  jobs: PublicJobSummary[];
};

export type JobCollection = {
  items: PublicJobSummary[];
  pagination: { page: number; page_size: number; total_items: number; total_pages: number };
};

export const apartmentPropertyTypes = [
  "apartment", "house", "studio", "room", "office", "commercial", "land", "other",
] as const;

export type ApartmentPropertyType = (typeof apartmentPropertyTypes)[number];

export type ApartmentSearch = {
  query?: string;
  city?: string;
  area?: string;
  property_type?: ApartmentPropertyType;
  bedrooms?: number;
  min_price?: number;
  max_price?: number;
  page?: number;
  page_size?: number;
};

export type PublicApartmentOwnerSummary = {
  public_ref: string;
  slug: string | null;
  public_name: string;
  city: string | null;
  area: string | null;
  active_listing_count: number | null;
  public_detail_url: string | null;
};

export type PublicImage = {
  url: string;
  alt: string | null;
};

export type ApartmentListing = {
  bedroom_count?: number | null;
  size_sqm?: number | null;
  amenities?: Partial<Record<'water'|'electricity'|'bathroom'|'toilet'|'kitchen'|'parking', boolean>>;
  advertiser_role?: 'owner' | 'representative' | 'agent' | null;
  public_ref: string;
  slug: string;
  title: string;
  city: string | null;
  area: string | null;
  commune: string | null;
  quartier: string | null;
  rent: number | null;
  currency: string | null;
  number_of_rooms: number | null;
  description: string | null;
  property_type: ApartmentPropertyType | null;
  availability_state: string | null;
  images: PublicImage[];
  owner: PublicApartmentOwnerSummary | null;
  public_detail_url: string;
  visit_url: string | null;
};

export type ApartmentCollection = PublicCollection<ApartmentListing> & {
  total: number;
  page: number;
  page_size: number;
  filters: { property_types: ApartmentPropertyType[] };
};

export type PublicApartmentOwnerProfile = {
  public_ref: string;
  slug: string | null;
  public_name: string;
  city: string | null;
  area: string | null;
  description: string | null;
  active_apartment_count: number;
  apartments: ApartmentListing[];
  public_detail_url: string | null;
};

export type HotelRoomType = {
  name: string;
  price: number | null;
  currency: string | null;
  rental_period: string | null;
  capacity: number | null;
  total_rooms: number | null;
  image_reference: string | null;
  image_references: string[];
  description: string | null;
};

export type HotelListing = {
  public_ref: string;
  slug: string;
  name: string;
  description: string | null;
  country_code: string | null;
  city: string | null;
  area: string | null;
  commune: string | null;
  quartier: string | null;
  address_line: string | null;
  landmark: string | null;
  room_types: HotelRoomType[];
  public_detail_url: string;
  booking_url: string | null;
};

export type WenzeImage = PublicImage & { display_order: number };
export type WenzeProductVariant = { public_ref:string; label:string; variant_type:string|null; stock_quantity:number|null; available_stock:number|null; is_available:boolean; buy_url:string|null };
export type WenzeFulfillment = { estimates?: {preparation: string|null; delivery: string|null}; accepted_payment_methods?:Array<"cash"|"mobile_money"|"other">; methods:Array<"pickup"|"delivery">; delivery:{ fee_type:"free"|"fixed"|null; fee:string|null; currency:string|null; areas:string[] }|null };
export type WenzeStoreType = "online_only" | "online_and_physical";
export type WenzeStoreSummary = { business_contact_url?:string|null; selling_mode?: "shop" | "individual"; profile_image?: PublicImage | null; cover_image?: PublicImage | null; public_ref:string; slug:string|null; name:string; description:string|null; opening_hours?:string|null; return_exchange_terms?:string|null; category:string|null; store_type?:WenzeStoreType|null; country_code:string|null; city:string|null; area:string|null; commune:string|null; quartier:string|null; address:string|null; landmark:string|null; public_detail_url:string; whatsapp_url:string|null; order_url?:string|null; fulfillment:WenzeFulfillment };
export type WenzeProduct = { seller_profile?: SharedPublicProfile | null; business_contact_url?:string|null; condition?:string|null; public_ref:string; slug:string|null; name:string; description:string|null; category:string|null; price:string|null; currency:string|null; price_negotiable:boolean; published_at?:string|null; advertised_price_checkout_available?:boolean; individual_proposal_available?:boolean; individual_inquiry_available?:boolean; available_stock:number|null; has_variants:boolean; variant_type:string|null; variants:WenzeProductVariant[]; images:WenzeImage[]; public_detail_url:string; buy_url:string|null; store:WenzeStoreSummary|null; fulfillment:WenzeFulfillment };
export type WenzeStore = WenzeStoreSummary & { products:WenzeProduct[] };
export type WenzeSearch = { query?:string; city?:string; area?:string; category?:string; limit?:number; cursor?:string };
