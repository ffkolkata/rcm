# Project memory

## Product intent & audience

- App is a Kolkata FF–style results/market site being rebranded to **ROYAL CLUB MEMBERS** while preserving existing visual structure (layout, tables, number cards, statistics, navigation).
- User's full build spec targets a custom WordPress plugin (PHP 8.2+, MySQL, REST API, PWA, WhatsApp/UPI payment verification flow, referrals, admin panel). Assistant clarified this environment builds a React + Supabase web app, not an installable WP plugin ZIP; decision pending on whether to proceed as a dynamic standalone web app.
- Key functional goals from spec (framework-agnostic): dynamic admin-controlled daily results/market rates, historical records, real member statistics (no fake/random data), auth + user dashboard, payment submission with admin verification (never auto-approve from screenshots), receipts, referral codes with fraud prevention, notification system, installable PWA with working Download App / Get Results Faster buttons.
- Audience: public visitors (today's results, history, stats) plus authenticated members with self-service profiles; admin manages all displayed data.

## Brand personality & voice

- Premium, professional, trustworthy tone befitting a members club handling payments and results.
- Brand name to display: "ROYAL CLUB MEMBERS" (replaces prior branding).

## Visual design & UX direction

- Reference look from existing pages: yellow/red color scheme (Kolkata FF style), dense data tables, stat number cards — preserve closely.
- Spec's aesthetic targets: modern glassmorphism, 3D-inspired accents, animated statistics, smooth transitions, light/dark themes, user-toggleable sound effects, loading/notification animations, mobile-first responsive layout.
- Use lucide-react for icons; Lucide icon for logo per global instructions.

## Decisions, constraints & rationale

- Branding replaced with ROYAL CLUB MEMBERS; all existing components/tables/stats/navigation retained.
- Environment constraint: cannot deliver WordPress plugin ZIP; proposal made to build equivalent functionality as React + Supabase dynamic app with admin panel. Awaiting user confirmation before building.
- Data must be dynamic from database (admin-editable), never hardcoded in frontend.
- Payments: WhatsApp deep-link with prefilled message (user ID, username, type, amount, ref) to configurable number; UPI instructions configurable; screenshot upload with secure/non-guessable URLs; admin-only approval workflow (Pending/Approved/Rejected); unique receipt ID generation.
- Security expectations carried into app design: input validation, prepared statements, XSS/CSRF protection, secure file upload (type/size limits), permission checks, secrets never in frontend code.

## Open questions & assumptions

- User hasn't yet confirmed whether to proceed with the React/Supabase rebuild (with admin panel) instead of the WordPress plugin.
- Whether the yellow/red Kolkata FF palette should remain or shift toward the "royal/premium" branding.
- AI support: architecture to be integration-ready with FAQ fallback; provider and key management TBD.
- Exact WhatsApp business number, UPI ID/instructions, and donation details are configurable values not yet supplied.
- Payment amounts, membership/admission workflow details, and referral reward rules not yet specified.