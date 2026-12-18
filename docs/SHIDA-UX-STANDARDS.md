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
