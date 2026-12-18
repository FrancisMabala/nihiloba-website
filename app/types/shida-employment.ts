export type EmploymentApplicationStatus =
  | "received"
  | "under_review"
  | "shortlisted"
  | "interview_proposed"
  | "interview_confirmed"
  | "offered"
  | "hired"
  | "rejected"
  | "withdrawn"
  | "closed";

export type EmploymentStatusHistoryItem = {
  status: EmploymentApplicationStatus;
  created_at: string | null;
  notification_status: string | null;
};

export type EmploymentMessage = {
  sender: "you" | "other" | "system";
  channel: string | null;
  message_type: string | null;
  body: string;
  signature?: {
    text: string;
    logo: {url: string} | null;
    contacts: Partial<Record<"email" | "phone" | "website", string>>;
  };
  delivery_status: string | null;
  created_at: string | null;
};

export type CandidateApplication = {
  reference: string;
  revision?: number;
  job_title: string;
  offer_removed?: boolean;
  job_location?: string | null;
  employer_name: string;
  status: EmploymentApplicationStatus;
  created_at: string | null;
  submission_source?: "web" | "whatsapp" | "unknown";
  communication_channel: string | null;
  email_handoff_status: string | null;
  interview: {
    date: string | null;
    time: string | null;
    location: string | null;
    notes: string | null;
    meeting_link: string | null;
  };
  status_history: EmploymentStatusHistoryItem[];
  messages: EmploymentMessage[];
  email_handoff_contact: { recruiter_email: string } | null;
  documents?: { cv: string | null; motivation_letter: string | null; diploma?: string | null;
    certificate?: string | null; other?: string | null };
  actions?: {
    direct_contact_channels?: ("whatsapp"|"phone"|"email")[];
    reply: boolean;
    withdraw: boolean;
    legacy_interview_accept: boolean;
    follow_up: { can_request: boolean; eligible_at: string | null; outstanding: boolean; reason: string | null };
  };
};

export type EmploymentSession = {
  test_data?: boolean;
  display_name: string;
  account_type: string | null;
};
