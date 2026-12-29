# SHIDA UX standards

This is the mandatory definition of done for new pages, features, changes and fixes. Apply it automatically. Modernize the interface touched by the task and keep unrelated surfaces out of scope.

## Choose a reference before editing

Inspect the rendered modern page, components, tokens, callers and tests. When no mockup exists, derive the layout from the closest approved pattern. The newest approved design supersedes older examples. Never copy a legacy screen just because its function matches.

- Inspect [Personal WhatsApp sign-in](../app/components/shida/personal-whatsapp-login.tsx), [code input](../app/components/shida/verification-code.tsx), [authentication styles](../app/components/shida/auth-design.css) and [account security](../app/components/shida/account-security.tsx). Keep Personal and Business credential flows separate.
- Extend [the shared confirmation dialog](../app/components/shida/confirmation-dialog.tsx). Start visual checks from [sign-in](../tests/browser/personal-whatsapp-login.browser.ts) and [confirmations](../tests/browser/confirmations.browser.ts).

For cross-app visual comparison, use the SHIDA Business login, organization registration and onboarding, Général, recruitment settings, screening questionnaire editor, offers and confirmation dialogs. Reuse local implementations within each application. Keep separate builds, authentication scopes and permissions intact.

## One implementation per pattern

Audit shared code before creating anything. Extend the canonical component for all consumers. If absent, build a reusable component. Share typography, spacing, color, radius, icon size and interaction tokens. Avoid page-specific overrides and competing design systems.

- Share authentication layouts, responsive navigation, page headers, section headings, settings rows, contextual icons and menus.
- Share primary and secondary buttons, text actions, badges, search, filters, tabs, fields, selects, switches and uploads.
- Share dialogs, notification surfaces and loading, error and empty states.

## Visual and interaction rules

Use a white canvas, modern sans-serif type, near-black headings, dark gray secondary text, SHIDA green primary actions, pastel icon backgrounds and consistent rounded corners. Separate sections with alignment, hierarchy and generous balanced spacing. Keep wording concise.

Remove beige and serif treatments, heavy shadows, nested cards, redundant containers, separators, decorative chevrons and native disclosure markers. Style semantic controls and preserve visible focus, labels and keyboard operation. Avoid tiny text, oversized icons, duplicated headings, internal identifiers, excessive explanation and competing actions.

Settings rows use a meaningful outline icon in a pastel rounded square, semibold title, short value or description and a status badge when useful. Align contextual actions right on desktop and stack when needed. Prefer green text for secondary operations. Reserve filled green for the main action. Reveal configuration forms on request.

All confirmations, warnings, information, help and recovery prompts use the shared modal. Center a pastel icon, title and short explanation on a rounded white surface with subtle dimming. Provide a clear primary action, appropriate destructive styling and a cancel or close action. Omit divider lines. Support accessible naming, focus containment and restoration, Escape and keyboard navigation. Follow the approved mobile presentation for each pattern.

For Business security, group masked sign-in methods, shared recovery, devices and sessions, and account protection. Show the current device once with a badge. Keep credentials and recovery information private to the account holder. Never expose secrets.

Keep the shell during ordinary navigation. Use localized inline progress, clear empty states and actionable errors. Prevent unrelated content flashes, legacy interstitials, generic technical errors, unnecessary reloads and full-page beige or gray loaders.

Keep desktop actions near their content. On mobile use a readable single column where appropriate, comfortable targets, accessible primary actions and adapted tables. Hide desktop marketing content when space is limited. Prevent horizontal overflow.

## Replace obsolete interfaces completely

Trace imports, dynamic consumers, styles, routes, direct links, redirects and tests before removal. Migrate all callers. Remove obsolete components, layouts, templates, markup, stylesheets, selectors, tokens, navigation and authentication redirects, loading, empty and error screens, unused imports and dependencies. Replace obsolete UI assertions with equivalent or stronger coverage of the new behavior. Preserve business logic, security checks, accessibility, translations, API contracts and user data. Never retain a duplicate implementation, legacy fallback or hidden design flag.

## Acceptance and evidence

1. Search for old imports, routes, selectors and consumers again. Verify the old UI is unreachable through direct URLs, ordinary navigation, refresh and browser back and forward. Preserve required link destinations and secure handoffs.
2. Render desktop and mobile. Test empty, populated, loading and error states in every supported locale, including FR, EN, LN and SW where supported. Check long copy, alignment, typography, spacing, overflow, touch targets, focus and keyboard interaction.
3. Exercise existing functionality and permissions with focused tests. Run applicable lint, type and build checks. Compilation alone cannot establish visual acceptance.
4. Capture desktop and mobile screenshots with synthetic data when browser tooling is available. Compare against these references and correct inconsistencies before completion. Add focused visual regression tests for shared components and key layouts where practical. Update this document and visual baselines together when the approved design evolves. Record unverified states explicitly.

Include a **Legacy cleanup** section in every implementation report. List each item even when none applies.

- Legacy components deleted
- Legacy styles removed
- Obsolete routes removed
- Shared components reused
- Remaining legacy dependencies and reasons

## WhatsApp verification

Use [WhatsAppVerification](../app/components/shida/whatsapp-verification.tsx) for Personal sign-in and registration. Show the official number and message from the same challenge, with immediate code input and explicit WhatsApp launch. Keep paste local. See [visual checks](../tests/browser/personal-whatsapp-login.browser.ts).
## Management pattern v1, 26 December 2026

Use the [management skill](../.agents/skills/shida-management-ux/SKILL.md) and [shared components](../app/components/shida/management-ui.tsx). The [manifest](../management.tokens.json) defines the shared scale. ManagementTitle uses 22/28 at weight 700, relative to user text scaling. Use a single title and no divider below the workspace heading. Use HorizontalFilterBar, preserve the owning route’s selection and scroll state, and keep search compact. Run npm run check:management. For public pages retain existing typography.

### Website migration checklist

| Area and destination | Implemented | Further acceptance |
| --- | --- | --- |
| Services seller, view=plus | Grouped capability-aware destinations, provider control, notifications | Retail eligibility depends on the existing counter preference |
| Services profile and activity | Shared identity editor, private preview, public sharing, reviews and preferences | First active or published offering reviews only. No portfolio or media mutation. Verify conflicts, full storefront parity and sharing end to end |
| Services templates and settings | Capability-filtered library, appearance, target chooser and draft confirmation | Recheck eligibility in existing draft workflow, verify create, archive, apply and issued documents end to end |
| Services work, services, calendar, counter, finance | Shared title, filters for conversations, catalogue, work, calendar, counter, report type and period | Check other nested editors, statistics and route restoration |
| Wenze management, shop, conversations | Shared seller title, secondary navigation, seller search, unread and follow-up | A filtered page with a continuation shows More without an empty notice. Verified FR and EN at 320, 393, 430 enlarged and 1440. Verify seller thread and provider switching against updated backend |
| Restaurant and Malewa seller | Shared title and local navigation | Audit nested forms and filters |
| Meda owner and enquiries | Title and owner navigation | Audit remaining nested views |
| Misala candidate, apartment owner, managed activities, individual article, saved stock and space selector | Shared title | Audit nested navigation and statistics |

Status remains partial. Services Plus, profile, quote and bill libraries, appearance, clients and catalogue received synthetic browser checks. Other marketplace renders, full back restoration, visual regression baselines and discovery in a fresh agent session remain unverified. No hosted runs are required to execute the local command.

### Public discovery, December 2026

Restaurants & Malewa and Services use the shared illustrated hero at every
width. Keep the Lingala slogan as text, the artwork transparent, and the search
action green. Use a single scrollable category row, visible keyboard focus and
responsive results in catalogue order. Use compact service cards without a
blank photo area. The public browser contract is in
[public-standard](../tests/browser/public-standard.browser.ts).
