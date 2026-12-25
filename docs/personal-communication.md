# Personal notification preferences and ended sessions

In Messages → Preferences, expand Email and SHIDA offers. The account owner can give or withdraw consent for optional offers inside the SHIDA inbox. For a verified sign-in email, choose a category and give or withdraw consent for that category. These are stored preferences only. The Website does not send emails, trigger a campaign, enable browser push or modify WhatsApp or security settings. A stale preference requires a fresh read and a new explicit action. Closing the panel discards the local view.

In the personal account settings, expand Ended sessions to see the last 20 session intervals. This separate read has no sign-out controls. Existing active session handling is unchanged. An expired session or load failure does not display as an empty list.

Reuses the personal cookie and session binding, security and notification gateways, locale copy and the existing layout. Adds no library or production schema dependency. No existing component, style or public link removed. Anonymous, cross-origin and stale-session denials are covered in the gateway tests. The notifications Playwright spec uses synthetic views and checks all four Website locales.
