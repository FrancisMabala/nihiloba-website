# Platform favourites — local candidate, 5 December 2026

Mon espace now has a responsive Mes favoris view, using the existing Personal
session. The view pages saved relationships, filters Wenze items,
shows public Wenze price/seller/location where provided, and allows direct
removal. Unavailable targets have no private details or public link and remain
removable. Empty and error states use FR/EN/LN/SW copy.

Variant and reservation-aware stock labels are deferred. The favourites card
does not guess stock from the listing's base quantity; the product detail keeps
the canonical purchase availability. Public-safe seller context is evaluated
per visible item on a bounded page.

Wenze product and boutique hearts continue using their existing account-owned
relation endpoint. Successful toggles synchronize matching cards in the same
page; a failed write restores the previous state. A guest's intended save is
kept in tab session storage for at most ten minutes and completed after the
existing Personal login succeeds on the same page. This stores no credential,
identity or product details beyond the public reference. The Wenze-local saved
panel has become a link to Mon espace.

The Website proxy permits only bounded read filters and opaque-key deletion,
binds requests to the existing Personal session, enforces same-origin mutation,
and returns private no-store responses. Deploy the Backend endpoint before this
Website candidate. No new environment variable or authentication mechanism is
required.

Meda is not shown because the shared backend relation model has no Meda target.
Other marketplaces' saved records can appear through the existing shared
relationship table as details-free, removable placeholders. Their filters and
public card/detail hearts need marketplace-specific public eligibility and
redaction integration before they can expose details. The Services relationship
currently represents a provider profile rather than an individual service
offer. No production or physical-device acceptance is claimed here.
