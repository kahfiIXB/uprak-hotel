# UPRAK HOTEL - Project Progress

## Current phase

- Tahap 5: Modul utama hotel
- Status: Implementasi modul operasional utama selesai sebagian. Pengaturan sistem dan penukaran voucher ditunda; validasi database mutatif dan uji browser masih pending.

## Stage 1 - Project foundation

### Completed
- Audited the existing Next.js App Router project.
- Confirmed the baseline lint and production build pass.
- Identified the project as a fresh Next.js 16.5.0 TypeScript setup.
- Configured the warm-luxury design tokens and Plus Jakarta Sans.
- Added initial reusable UI primitives.
- Added `.env.example` for local, authentication, Midtrans, and WhatsApp configuration.
- Replaced the generated homepage with the UPRAK HOTEL warm-luxury entry page.

### Files changed
- `app/layout.tsx`
- `app/globals.css`
- `app/page.tsx`
- `src/components/ui/button.tsx`
- `src/components/ui/status-badge.tsx`
- `.env.example`
- `PROJECT_PROGRESS.md`

### Dependencies added
- None. The project dependency manifest was not changed.

### Validation
- Baseline lint: passed.
- Baseline production build: passed.
- Stage 1 lint: passed.
- Stage 1 production build: passed.
- `lucide-react` installation was attempted but could not complete because npm dependency resolution stalled in this environment.

### Pending
- Database migration execution and seed data.
- Local Laragon MySQL connection.
- Authentication and RBAC.
- Feature modules.
- Production credentials and provider credentials.
- Lucide icon dependency once package installation is available.
- Prisma package resolution and generated client.

## Stage 2 - Database and Prisma

### Completed
- Designed the core MySQL domain schema for users, roles, customers, rooms, reservations, payments, housekeeping, services, vouchers, complaints, reviews, notifications, audit logs, and OTP.
- Added `prisma/schema.prisma` with internal enum and relational constraints.
- Diagnosed npm registry connectivity and completed exact dependency installation using stable Prisma 6.16.3.
- Added a dedicated Laragon database `uprak_hotel` without deleting existing databases or tables.
- Configured local `DATABASE_URL` in the gitignored `.env` file.
- Generated Prisma Client 6.16.3.
- Created and applied migration `20261209064308_init`.
- Added an idempotent seed for three facilities, two room types, and three rooms.
- Added `src/lib/prisma.ts` for managed Prisma client reuse.
- Added database scripts to `package.json`.

### Files changed
- `prisma/schema.prisma`
- `prisma/migrations/20261209064308_init/migration.sql`
- `prisma/seed.mjs`
- `src/lib/prisma.ts`
- `package.json`
- `package-lock.json`
- `.env`
- `PROJECT_PROGRESS.md`

### Dependencies added
- `prisma@6.16.3`
- `@prisma/client@6.16.3`
- `zod@3.25.76`
- `lucide-react@0.468.0`

### Blockers
- None for local stage two completion.
- Production `DATABASE_URL`, Railway credentials, Midtrans credentials, and WhatsApp provider credentials remain intentionally unavailable.
- Prisma 6 reports that package.json `prisma.seed` configuration is deprecated; this is only a warning and migration should use a Prisma config file if upgrading to Prisma 7.
- Latest Prisma 8 release candidate was not selected because the project uses the stable 6.16.3 release.

### Validation
- Stage 1 lint: passed.
- Stage 1 production build: passed.
- Stage 2 lint: passed.
- Stage 2 production build: passed.
- Prisma schema validation: passed.
- Laragon MySQL connection: passed.
- Migration status: database schema up to date.
- Migration and table count: 19 tables.
- Seed rerun: passed; retained 2 room types, 3 facilities, and 3 rooms with no duplicates.

## Stage 3 - Authentication and Authorization

### Completed
- Implemented staff login through the existing `User` Prisma model.
- Implemented customer login and registration without a duplicate authentication table.
- Restricted staff login to internal roles and customer login to `CUSTOMER`.
- Added bcrypt password hashing and Zod login/registration validation.
- Added signed JWT/HS256 session cookies with HttpOnly, Secure in production, SameSite=Lax, and seven-day expiry.
- Added server-side `requireSession` and `requireRole` authorization helpers.
- Added Next.js Proxy optimistic protection for `/dashboard/:path*` and `/account/:path*`.
- Added server-side dashboard/account role checks and unauthorized state.
- Added customer login, customer registration, staff login, account, dashboard, and logout UI.
- Added same-origin validation for authentication POST endpoints.

### Files changed
- `src/lib/auth/password.ts`
- `src/lib/auth/validation.ts`
- `src/lib/auth/session.ts`
- `src/lib/auth/authorization.ts`
- `src/lib/auth/security.ts`
- `src/proxy.ts`
- `src/components/auth/auth-form.tsx`
- `src/components/auth/logout-button.tsx`
- `app/api/auth/login/route.ts`
- `app/api/auth/customer/login/route.ts`
- `app/api/auth/customer/register/route.ts`
- `app/api/auth/logout/route.ts`
- `app/login/page.tsx`
- `app/register/page.tsx`
- `app/staff/login/page.tsx`
- `app/dashboard/layout.tsx`
- `app/dashboard/page.tsx`
- `app/account/page.tsx`
- `app/unauthorized/page.tsx`
- `package.json`
- `package-lock.json`
- `PROJECT_PROGRESS.md`

### Dependencies added
- `bcryptjs@2.4.3`
- `jose@6.1.0`
- `@types/bcryptjs@2.4.6`

### Validation
- Prisma schema validation: passed.
- Stage 3 lint: passed.
- Stage 3 production build: passed.
- Protected routes are dynamically rendered and redirected by session/server authorization.
- Temporary staff login test: passed.
- Temporary customer registration test: passed.
- Temporary customer login test: passed.
- Staff logout endpoint test: passed.
- Temporary test accounts were removed after validation.
- Invalid password and role behavior were implemented; automated browser-role tests remain pending.

### Blockers
- Production `AUTH_SECRET` is not configured; development uses a local fallback and refuses unsafe production startup.
- Automated browser testing was not available for full role matrix testing.
- OTP foundation remains deferred to Stage 7.

## Stage 4 - Dashboard and Frontend UI

### Completed
- Built a responsive dashboard shell with a forest sidebar and clean navbar.
- Added role-aware navigation for `ADMIN`, `MANAGER`, and `STAFF`.
- Built dashboard summary cards, reservation table, and room status panel.
- Built dummy management pages for rooms, reservations, customers, payments, and reports.
- Built a warm-luxury public customer website with hero, room search, room cards, and footer.
- Built customer navigation pages for rooms, facilities, and gallery.
- Reused status badges and summary cards with the existing Design System tokens.
- Kept authentication and Prisma implementation unchanged.

### Files changed
- `app/page.tsx`
- `app/rooms/page.tsx`
- `app/facilities/page.tsx`
- `app/gallery/page.tsx`
- `app/dashboard/layout.tsx`
- `app/dashboard/page.tsx`
- `app/dashboard/rooms/page.tsx`
- `app/dashboard/reservations/page.tsx`
- `app/dashboard/customers/page.tsx`
- `app/dashboard/payments/page.tsx`
- `app/dashboard/reports/page.tsx`
- `src/components/dashboard/sidebar.tsx`
- `src/components/dashboard/header.tsx`
- `src/components/dashboard/summary-card.tsx`
- `src/components/public/site-header.tsx`
- `src/components/public/room-card.tsx`
- `PROJECT_PROGRESS.md`

### Dependencies added
- No new dependencies. Existing Lucide, Tailwind, and Zod packages were reused.

### Validation
- Stage 4 lint: passed.
- Stage 4 production build: passed.
- Dashboard and management routes are dynamically rendered through existing authentication.
- Public website routes `/`, `/rooms`, `/facilities`, and `/gallery` build statically.
- Role restrictions for customer management, payments, and reports use `ADMIN`/`MANAGER`.
- Room and reservation routes use `ADMIN`/`MANAGER`/`STAFF`.

### Blockers
- Management pages currently use dummy operational data because their CRUD backend modules are not implemented yet.
- Payment and report values are presentation placeholders until Stage 5/6 data services exist.
- Full visual browser testing and role screenshots remain pending.

## Stage 5 - Main hotel modules

### Completed
- Replaced dashboard and report placeholders with operational reservation, room, revenue, payment, and activity data.
- Added CSV export for operational reports.
- Added reservation search/filter/detail and staff reservation creation, with server-side validation, role checks, status transitions, and audit records.
- Added customer profile editing and archiving, plus operational guest-profile creation with duplicate/account-conflict checks.
- Added facility and housekeeping management, including validated task transitions and room-status synchronization.
- Added extra-service CRUD and customer booking selections using server-side prices already stored in reservation snapshots.
- Added voucher CRUD for administrators/managers only. Voucher redemption is not connected to reservations.
- Added customer complaint submission, staff complaint handling, review submission, and review moderation.
- Added an ADMIN-only, read-only audit log page.
- Expanded dashboard navigation for the operational modules.

### Files changed
- `app/dashboard/page.tsx`
- `app/dashboard/reports/page.tsx`
- `app/dashboard/payments/page.tsx`
- `app/dashboard/reservations/page.tsx`
- `app/dashboard/customers/page.tsx`
- `app/dashboard/rooms/page.tsx`
- `app/dashboard/facilities/page.tsx`
- `app/dashboard/housekeeping/page.tsx`
- `app/dashboard/extra-services/page.tsx`
- `app/dashboard/vouchers/page.tsx`
- `app/dashboard/complaints/page.tsx`
- `app/dashboard/reviews/page.tsx`
- `app/dashboard/audit-logs/page.tsx`
- `app/api/hotel/reports/export/route.ts`
- `app/api/hotel/reservations/route.ts`
- `app/api/hotel/reservations/[id]/route.ts`
- `app/api/hotel/customers/route.ts`
- `app/api/hotel/customers/[id]/route.ts`
- `app/api/hotel/facilities/route.ts`
- `app/api/hotel/facilities/[id]/route.ts`
- `app/api/hotel/housekeeping/route.ts`
- `app/api/hotel/housekeeping/[id]/route.ts`
- `app/api/hotel/extra-services/route.ts`
- `app/api/hotel/extra-services/[id]/route.ts`
- `app/api/hotel/vouchers/route.ts`
- `app/api/hotel/vouchers/[id]/route.ts`
- `app/api/hotel/complaints/route.ts`
- `app/api/hotel/complaints/[id]/route.ts`
- `app/api/hotel/reviews/route.ts`
- `app/api/hotel/reviews/[id]/route.ts`
- `app/rooms/page.tsx`
- `app/account/feedback/page.tsx`
- `src/components/dashboard/header.tsx`
- `src/components/dashboard/sidebar.tsx`
- `src/components/dashboard/customer-management.tsx`
- `src/components/dashboard/reservation-management.tsx`
- `src/components/dashboard/facility-management.tsx`
- `src/components/dashboard/housekeeping-management.tsx`
- `src/components/dashboard/extra-service-management.tsx`
- `src/components/dashboard/voucher-management.tsx`
- `src/components/dashboard/complaint-management.tsx`
- `src/components/dashboard/review-management.tsx`
- `src/components/public/room-booking-button.tsx`
- `src/components/public/booking-room-card.tsx`
- `src/lib/hotel/validators.ts`
- `src/lib/hotel/reservation-service.ts`
- `PROJECT_PROGRESS.md`

### Dependencies added
- None.

### Validation
- ESLint: passed.
- TypeScript check (`tsc --noEmit --incremental false`): passed.
- `git diff --check`: passed.
- Production build compiled, but prerendering failed on `/gallery` because runtime data is accessed outside a Suspense boundary.
- No database-mutating tests were run; role-matrix API tests and manual browser checks remain pending.

### Blockers
- System settings remain deferred because there is no settings model in the current schema; no schema or migration changes were made.
- Voucher redemption remains deferred because the current schema does not associate vouchers with reservations.
- The `/gallery` prerender/build issue is outside this Stage 5 scope and remains unresolved.
- Midtrans Sandbox credentials/real Sandbox validation and WhatsApp OTP remain pending from their respective stages.

## Stage 6 - Midtrans Integration

### Completed
- Added a server-side Midtrans service layer for Snap and status APIs.
- Added Sandbox configuration separated by environment variables.
- Added mock mode for local development when Sandbox credentials are unavailable.
- Added Midtrans transaction creation from an existing reservation and server-calculated gross amount.
- Added Snap token storage and provider transaction identifier storage.
- Added public webhook route with signature validation and server-side status verification.
- Added idempotent notification processing using a unique notification key.
- Added out-of-order status protection so successful payments are not downgraded to pending, deny, expire, or cancel.
- Added payment/reservation synchronization for settlement, capture, cancel, expire, refund, and deny mapping.
- Added authenticated server-side status check endpoint.
- Removed direct staff PATCH status updates from the existing payment route; status is now server/provider-controlled.
- Added migration `20261210000000_midtrans_notification_idempotency`.

### Files changed
- `src/lib/payments/midtrans.ts`
- `src/lib/payments/payment-service.ts`
- `src/lib/payments/process-notification.ts`
- `app/api/midtrans/notification/route.ts`
- `app/api/midtrans/status/[orderId]/route.ts`
- `app/api/hotel/payments/route.ts`
- `app/api/hotel/payments/[id]/route.ts`
- `prisma/schema.prisma`
- `prisma/migrations/20261210000000_midtrans_notification_idempotency/migration.sql`
- `.env.example`
- `.env`
- `PROJECT_PROGRESS.md`

### Dependencies added
- No new dependency. Midtrans APIs are accessed through the server-side Fetch API.

### Validation
- Prisma schema validation: passed.
- Midtrans notification migration deployed: passed.
- Prisma Client regenerated: passed.
- Stage 6 lint: passed.
- Stage 6 production build: passed.
- Mock Snap transaction creation: passed.
- Mock settlement webhook: passed.
- Duplicate settlement webhook: passed as idempotent.
- Mock expire/cancel/deny after settlement: passed; successful status was preserved.
- Invalid webhook signature: rejected with HTTP 403.
- Midtrans status check mock: passed.
- Mock test records and temporary accounts: cleaned.
- Existing database seed and unrelated records: preserved.

### Blockers
- Real Midtrans Sandbox credentials are not configured.
- Real Midtrans Sandbox Snap redirect cannot be executed until `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, and merchant configuration are provided.
- Real webhook signature/status verification remains available but is inactive while mock mode is enabled.
- WhatsApp OTP remains deferred.

## Stage 7 - WhatsApp OTP (inactive in registration)

### Current status
- Customer registration no longer displays or calls WhatsApp OTP; the required phone number is stored as ordinary, unverified contact data.
- OTP API routes, provider code, environment variables, and Prisma model remain in the repository but are dormant in the customer registration flow.
- No schema, migration, seed, or dependency changes were made for this deactivation.

### Completed
- Extended the existing `OtpRequest` model; no duplicate OTP table or authentication system was added.
- Added Meta WhatsApp Cloud API template delivery and a development-only mock provider.
- Added OTP send and verify endpoints with Zod validation and same-origin checks.
- Added six-digit cryptographically random OTPs, stored only as HMAC-SHA256 hashes.
- Added five-minute expiry, 60-second resend cooldown, five attempts per OTP, and hourly phone/IP limits.
- Added transaction locking for issue/verify and one-time OTP consumption within customer registration.
- Originally required OTP during registration; that requirement and UI have since been removed.
- Added migration `20261210050000_otp_rate_limits` and applied it to the local database.

### Files changed
- `prisma/schema.prisma`
- `prisma/migrations/20261210050000_otp_rate_limits/migration.sql`
- `src/lib/otp/provider.ts`
- `src/lib/otp/service.ts`
- `app/api/auth/otp/send/route.ts`
- `app/api/auth/otp/verify/route.ts`
- `app/api/auth/customer/register/route.ts`
- `src/components/auth/auth-form.tsx`
- `.env.example`
- `PROJECT_PROGRESS.md`

### Dependencies added
- None. Existing Prisma, Zod, and Fetch API were reused.

### Validation
- Prisma schema validation: passed.
- OTP migration deployment and Prisma Client generation: passed.
- Lint: passed.
- Production build: passed.
- Local mock send, correct verification, and verified customer registration: passed.
- Wrong-code attempts were rejected; attempt ceiling returned HTTP 429.
- Resend cooldown returned HTTP 429.
- Unverified registration was rejected with HTTP 409.
- Cross-origin OTP request was rejected with HTTP 403.
- Expired OTP was rejected with HTTP 400 after setting the expiry using UTC database time.
- Database inspection confirmed OTP values are stored as hashes, not six-digit plaintext.
- Temporary OTP requests and test customer account were removed; pre-existing seed data was preserved.

### Blockers
- Meta WhatsApp Business credentials were not configured and no real messages were sent; credentials are not needed while the feature is inactive.
- Local MySQL `NOW()` uses a different timezone from application UTC timestamps; expiry test setup must use `UTC_TIMESTAMP()` to avoid a false-positive test.

## Stage 8 - Testing and Quality Assurance

### Completed
- Added a repeatable local-only Stage 8 integration runner at `scripts/qa-stage8.mjs`.
- Added `npm run qa:stage8`; the runner rejects any database outside local `uprak_hotel`.
- Verified authentication, staff/customer login, logout, same-origin protection, and role matrices.
- Verified CRUD authorization and operations for rooms, room types, facilities, customers, reservations, payments, and housekeeping.
- Verified concurrent reservation creation prevents double booking.
- Verified mock Midtrans Snap creation, settlement, expire, stale notification, duplicate notification, direct status mutation protection, and reservation synchronization.
- Verified mock WhatsApp OTP send, wrong/correct code behavior, registration, replay protection, and cross-origin rejection.
- Updated the Stage 8 QA runner to verify customer registration without OTP; the database-mutating suite was not rerun.
- Added strict reservation status transitions so invalid transitions such as pending-to-checkout or checked-out-to-cancelled are rejected.
- Fixed the customer CRUD transaction timeout by calculating the bcrypt password hash before opening the Prisma transaction.
- Performed responsive browser navigation checks at 390px and 1280px widths across public and authentication pages.

### Files changed
- `scripts/qa-stage8.mjs`
- `package.json`
- `app/api/hotel/reservations/[id]/route.ts`
- `app/api/hotel/customers/route.ts`
- `prisma/seed.mjs`
- `PROJECT_PROGRESS.md`

### Dependencies added
- None. Existing Prisma, bcrypt, Zod, Next.js, and browser tooling were reused.

### Validation
- Stage 8 integration suite: 108 checks passed, 108/108.
- Matrix coverage passed for ADMIN, MANAGER, STAFF, CUSTOMER, and unauthenticated requests.
- Concurrent double booking test passed.
- Reservation lifecycle and invalid status transition tests passed.
- Mock Midtrans settlement and duplicate notification tests passed; stale pending notifications did not downgrade settlement.
- Earlier mock OTP tests passed, including replay prevention and cross-origin rejection; they are no longer part of the current QA runner.
- Public/authentication pages returned HTTP 200 and had no horizontal overflow at 390px and 1280px.
- ESLint passed.
- Temporary users, customers, rooms, room types, facilities, reservations, payments, housekeeping tasks, audit history, and OTP rows were cleaned after testing.
- Demo accounts were added to the idempotent seed and verified through the login endpoints.

### Remaining blockers
- Real Midtrans Sandbox credentials remain unavailable; the WhatsApp OTP feature is inactive and no longer used during registration.
- A complete browser role matrix and signed-in dashboard interaction test require seeded staff sessions or browser automation credentials.
- Production Railway/ Vercel configuration and backup procedures remain external deployment work.

## Stage 1 Follow-up - Customer Booking

### Completed
- Added a public room-search form for check-in/check-out dates and guest counts.
- Added server-rendered availability results filtered by stay dates and room capacity.
- Added customer booking submission using the existing reservation API and service.
- The API derives the customer record from the authenticated customer session instead of trusting a customer ID from the browser.
- Added same-origin validation for reservation creation.
- Added server-side checks for past check-in dates, room availability, and room capacity.
- Added a customer account call-to-action linking to the existing room search and booking flow.
- Kept bcrypt, Prisma schema, migrations, seed data, configuration, and dependencies unchanged.

### Files changed
- `app/page.tsx`
- `app/rooms/page.tsx`
- `app/api/hotel/reservations/route.ts`
- `app/account/page.tsx`
- `src/components/public/room-card.tsx`
- `src/components/public/room-search-form.tsx`
- `src/components/public/booking-room-card.tsx`
- `src/components/public/room-booking-button.tsx`
- `src/lib/hotel/dates.ts`
- `src/lib/hotel/reservation-service.ts`
- `src/lib/hotel/validators.ts`
- `PROJECT_PROGRESS.md`

### Dependencies added
- None. Existing Next.js, React, Prisma, and Zod dependencies were reused.
- The installed dependencies were restored from the existing lockfile for validation; package manifests and lockfile were not changed.

### Validation
- ESLint: passed.
- TypeScript type-check: passed.
- Next.js route type generation: passed.
- `git diff --check`: passed.
- Database integration and booking QA were not run to avoid touching a database without explicit confirmation.

### Remaining blockers and risks
- Customer booking and concurrent double-booking still require runtime verification against the confirmed local project database.
- New reservations remain `PENDING`; pending reservations block availability until cancelled or otherwise transitioned. An expiration policy is not implemented and should be addressed alongside the payment flow in a later approved stage.
- Midtrans payment UI and customer payment flow remain outside this stage.

### Paket 1 - Core Customer Flow
- Replaced the date fields' read-only controlled state with interactive state and made check-out start no earlier than the day after check-in.
- Added responsive mobile navigation and role-aware links for customers and hotel staff.
- Preserved the selected room search when customers move between login and registration, with redirects restricted to the local `/rooms` path.
- Expanded `/account` into a customer dashboard with the existing room search form.
- Reused the existing room availability and reservation API; no customer history, reservation details, or payment flow was added.
- ESLint passed, TypeScript type-check passed, and `git diff --check` passed.
- No database integration or browser-console testing was performed.

#### Files changed for Paket 1
- `app/account/page.tsx`
- `app/login/page.tsx`
- `app/register/page.tsx`
- `app/page.tsx`
- `app/rooms/page.tsx`
- `src/components/auth/auth-form.tsx`
- `src/components/public/site-header.tsx`
- `src/components/public/room-search-form.tsx`
- `src/components/public/booking-room-card.tsx`
- `src/lib/auth/return-to.ts`

### Paket 2 - Customer Reservation History and Detail
- Added customer-only reservation history and detail pages backed by the existing reservation API.
- Added customer-scoped GET endpoints; list/detail queries derive the customer from the authenticated session and return only that customer's reservations.
- Customer API responses expose only reservation details needed by the customer UI; staff authorization for existing reservation mutations is unchanged.
- Added loading, empty, retryable error, and not-found/unavailable states, plus navigation from the customer header and account dashboard.
- No schema, migration, seed, dependency, authentication implementation, bcrypt, payment, or architecture changes.

#### Files changed for Paket 2
- `app/reservations/page.tsx`
- `app/reservations/[id]/page.tsx`
- `app/reservations/loading.tsx`
- `app/reservations/error.tsx`
- `app/api/hotel/reservations/route.ts`
- `app/api/hotel/reservations/[id]/route.ts`
- `app/account/page.tsx`
- `src/components/customer-reservations.tsx`
- `src/components/public/site-header.tsx`
- `src/lib/hotel/customer-reservations.ts`

#### Validation
- ESLint: passed.
- TypeScript type-check: passed.
- `git diff --check`: passed.
- Database and browser integration tests were not run.

### Paket 3 - Customer UI/UX and Responsiveness
- Refined homepage, room listing/search, customer account, reservation history, and reservation detail layouts using the Warm Luxury palette and responsive spacing.
- Improved tablet/mobile navigation, form controls, touch target sizes, keyboard focus visibility, error/empty/loading feedback, and reduced-motion behavior.
- Removed unverified homepage rating/location/hours and hard-coded room amenity claims; room cards now show database-backed capacity, area, description, and pricing only.
- Updated booking confirmation copy to reflect the existing reservation status without implying payment support.
- No backend, authentication, validation, access-control, database, dependency, payment, or architecture changes.

#### Files changed for Paket 3
- `app/globals.css`
- `app/page.tsx`
- `app/rooms/page.tsx`
- `app/account/page.tsx`
- `app/reservations/page.tsx`
- `app/reservations/[id]/page.tsx`
- `app/reservations/loading.tsx`
- `app/reservations/error.tsx`
- `src/components/public/site-header.tsx`
- `src/components/public/room-search-form.tsx`
- `src/components/public/room-card.tsx`
- `src/components/public/booking-room-card.tsx`
- `src/components/public/room-booking-button.tsx`
- `src/components/auth/logout-button.tsx`
- `src/components/customer-reservations.tsx`
- `src/components/ui/status-badge.tsx`
- `PROJECT_PROGRESS.md`

#### Validation
- ESLint: passed.
- TypeScript type-check: passed.
- `git diff --check`: passed.
- Browser/responsive visual testing was not run; database operations were not performed.

### Tahap 2 - Integrasi Pembayaran Midtrans
- Added customer payment creation for the authenticated customer's own pending reservation; the amount is read from the database, and repeated requests reuse an active pending payment.
- Added a server-side Snap service with fixed Sandbox endpoints, Sandbox-key validation, bounded requests, and a validated hosted-checkout redirect.
- Added customer payment status and instructions to reservation details, including a server-verified status refresh and localized pending/success/failure/expired/refund states.
- Hardened notifications with schema validation, request-size limits, constant-time signature comparison, server-side Midtrans status verification, amount/order validation, unique idempotency keys, row locking, audit history, and guarded payment/reservation transitions.
- Production endpoints and mock payments are disabled; no client bundle receives a server key. No database schema, migration, seed, dependency, bcrypt, or architecture changes.

#### Files changed for Tahap 2
- `.env.example`
- `app/api/hotel/payments/route.ts`
- `app/api/hotel/reservations/[id]/route.ts`
- `app/api/midtrans/notification/route.ts`
- `app/api/midtrans/status/[orderId]/route.ts`
- `src/components/customer-payment-panel.tsx`
- `src/components/customer-reservations.tsx`
- `src/lib/hotel/customer-reservations.ts`
- `src/lib/hotel/validators.ts`
- `src/lib/payments/customer-payment.ts`
- `src/lib/payments/midtrans.ts`
- `src/lib/payments/payment-service.ts`
- `src/lib/payments/process-notification.ts`
- `PROJECT_PROGRESS.md`

#### Validation and remaining work
- ESLint: passed.
- TypeScript type-check: passed.
- `git diff --check`: passed.
- No local or production database operations, Midtrans Sandbox requests, webhook delivery tests, or browser payment tests were run.
- Developer must add Sandbox credentials, configure the application base URL and Midtrans notification URL, then run end-to-end Sandbox scenarios before considering production readiness.

### Tahap 3 - CRUD Kamar dan Tipe Kamar Admin
- Replaced the room inventory placeholder with searchable, filterable room CRUD and added a dedicated room-type management page.
- Added room-type fields for name, description, capacity, nightly price, area, and existing facilities; customer room cards now display the database-backed facilities.
- Restricted inventory mutations and the room-type dashboard to ADMIN/MANAGER; STAFF remains read-only. API authorization and Zod validation remain server-side.
- Prevented room deletion when reservation or housekeeping history exists, and prevented room-type deletion while rooms reference it. Added explicit handling for missing records, duplicate names/numbers, and invalid foreign-key references.
- Kept the existing Prisma schema, migrations, seeds, authentication, payment integration, and dependency manifest unchanged.

#### Files changed for Tahap 3
- `app/api/hotel/rooms/route.ts`
- `app/api/hotel/rooms/[id]/route.ts`
- `app/api/hotel/room-types/route.ts`
- `app/api/hotel/room-types/[id]/route.ts`
- `app/dashboard/rooms/page.tsx`
- `app/dashboard/room-types/page.tsx`
- `app/page.tsx`
- `app/rooms/page.tsx`
- `src/components/dashboard/room-management.tsx`
- `src/components/dashboard/room-type-management.tsx`
- `src/components/dashboard/sidebar.tsx`
- `src/components/public/room-card.tsx`
- `src/components/public/booking-room-card.tsx`
- `src/lib/hotel/validators.ts`
- `PROJECT_PROGRESS.md`

#### Validation and remaining work
- ESLint: passed.
- TypeScript type-check: passed.
- `git diff --check`: passed.
- API authorization checks: STAFF room/room-type PATCH and CUSTOMER room POST returned HTTP 403; unauthenticated room POST returned HTTP 401.
- Invalid ADMIN room and room-type POST payloads returned HTTP 400 before any database operation.
- Prisma relations and delete protection were verified by schema/code inspection; no CRUD database mutations or browser UI tests were run.
- No dependencies were added.

### Paket 4 - Guest checkout
- Added guest booking with server-side validation, availability/capacity checks, server-calculated pricing, optional extra services, contact-based throttling, and atomic reservation/audit/access-token creation.
- Kept customer accounts and bcrypt authentication available as an optional booking path; guest profiles do not require a User account.
- Added reservation-scoped HttpOnly access cookies; only SHA-256 token hashes are persisted. Access remains available through 30 days after checkout.
- Connected guest reservation detail and Midtrans Sandbox payment/status flows; authorization remains server-side and payment amounts come from the reservation.
- Added a Prisma schema change and migration to make Customer accounts optional, store guest contact email, allow repeated guest phone numbers, and persist guest reservation access.

#### Files changed for Paket 4
- `prisma/schema.prisma`
- `prisma/migrations/20261216222200_guest_checkout/migration.sql`
- `src/lib/hotel/validators.ts`
- `src/lib/hotel/reservation-service.ts`
- `src/lib/hotel/guest-reservation-access.ts`
- `src/lib/hotel/customer-reservations.ts`
- `src/lib/payments/customer-payment.ts`
- `app/api/hotel/reservations/route.ts`
- `app/api/hotel/reservations/[id]/route.ts`
- `app/api/hotel/payments/route.ts`
- `app/api/midtrans/status/[orderId]/route.ts`
- `app/api/auth/customer/register/route.ts`
- `app/api/hotel/customers/route.ts`
- `app/api/hotel/customers/[id]/route.ts`
- `app/dashboard/customers/page.tsx`
- `src/components/dashboard/customer-management.tsx`
- `src/components/public/room-booking-button.tsx`
- `src/components/public/booking-room-card.tsx`
- `src/components/customer-reservations.tsx`
- `app/rooms/page.tsx`
- `app/reservations/[id]/page.tsx`
- `PROJECT_PROGRESS.md`

#### Dependencies and validation
- Dependencies added: none.
- ESLint: passed.
- TypeScript type-check: passed.
- Prisma schema validation: passed.
- `git diff --check`: passed.
- Prisma Client generation: passed after restarting the local Next.js development server that held the query-engine DLL.
- Guest booking API integration test: passed; reservation creation, scoped HttpOnly cookie, authorized detail access, and safe rejection when Sandbox credentials are missing were verified.
- The temporary test reservation and guest profile were cleaned up. No payment or external Midtrans request was created.
- Migration `20261216222200_guest_checkout` was applied to the verified local `uprak_hotel` database; migration status is up to date.
- Public `/rooms` page returned HTTP 200. Full browser UI and real Midtrans Sandbox checkout were not tested.

#### Remaining work
- Real Midtrans Sandbox credentials remain required for an actual hosted payment test.
- Run a full browser checkout and payment-status test after Sandbox credentials are configured.

### Manual payment and hotel image follow-up
- Replaced the customer-facing Midtrans/Snap payment flow with manual payment choices for CASH, CARD, and TRANSFER.
- Customer payments are created server-side from the reservation amount and enter `PENDING` until staff confirmation.
- Staff can create manual payments, confirm settlement, and reject or cancel payment records from the dashboard.
- Added printable 80 mm receipts for confirmed/manual settlements in the customer detail and payment dashboard.
- Removed Midtrans configuration variables from `.env.example`; local unused Midtrans credential variables were cleaned from `.env`.
- Added local image assets for the hotel hero, deluxe room, suite room, pool, and spa; gallery, facilities, room cards, and booking cards now display images.

#### Files changed for manual payment and images
- `app/dashboard/payments/page.tsx`
- `app/api/hotel/payments/route.ts`
- `app/api/hotel/payments/[id]/route.ts`
- `app/api/hotel/reservations/[id]/route.ts`
- `app/gallery/page.tsx`
- `app/facilities/page.tsx`
- `app/page.tsx`
- `app/rooms/page.tsx`
- `app/globals.css`
- `.env.example`
- `src/components/dashboard/payment-management.tsx`
- `src/components/customer-payment-panel.tsx`
- `src/components/customer-reservations.tsx`
- `src/components/public/room-card.tsx`
- `src/components/public/booking-room-card.tsx`
- `src/lib/payments/customer-payment.ts`
- `src/lib/hotel/validators.ts`
- `public/images/`
- `PROJECT_PROGRESS.md`

#### Validation
- ESLint: passed.
- TypeScript type-check: passed.
- Production build: passed, including all application routes.
- Aiven MySQL migration status: up to date.
- Manual payment API test passed: CASH payment created in `PENDING`, staff confirmed it to `SETTLEMENT`, and reservation changed to `CONFIRMED`.
- Temporary reservation, payment, history, and audit test records were removed.
- Browser validation of `/gallery` passed at desktop width; room, pool, suite, spa, and hero assets loaded locally.

### Bug-fix pass - payment integrity and reservation operations
- Removed client-submitted payment amounts as a source of truth; staff payments now use the reservation total read inside a serializable transaction.
- Added same-origin checks, bounded payment listing, serialized/idempotent pending-payment creation, and rejection of conflicting pending methods.
- Enforced an explicit payment state-transition matrix so completed/refunded/terminal payments cannot be downgraded or reopened; refunds are recorded in payment history and audit logs.
- Prevented cancellation of settled reservations until the payment is refunded, and avoided cancelling a completed stay when recording a refund.
- Synchronized room occupancy on check-in. Check-out now moves the room to cleaning and creates an auditable pending housekeeping task; rooms in maintenance/out-of-service are not overwritten.
- Reworked the Stage 8 regression cases to cover manual payments, duplicate requests, invalid origins, illegal status changes, refunds, and room/housekeeping lifecycle. Tests remain intentionally unrun because the configured `DATABASE_URL` targets Aiven `defaultdb`, not the QA runner's local-only `uprak_hotel`; no mutating suite was run against Aiven.
- Added an application-level error boundary so unexpected page failures show a recoverable message instead of a blank screen.
- Verified all five local hotel image URLs return HTTP 200 on the production server. Production smoke tests returned HTTP 200 for `/`, `/rooms`, `/facilities`, `/gallery`, `/login`, `/register`, and `/staff/login`.
- Browser navigation inspection surfaced intermittent local dev-server 500/HMR WebSocket failures while a production build was running concurrently. A clean production build with no concurrent dev server completed successfully; the temporary production server was stopped after smoke tests.

#### Files changed in this pass
- `app/api/hotel/payments/route.ts`
- `app/api/hotel/payments/[id]/route.ts`
- `app/api/hotel/reservations/[id]/route.ts`
- `app/error.tsx`
- `scripts/qa-stage8.mjs`
- `src/components/dashboard/payment-management.tsx`
- `src/lib/hotel/validators.ts`
- `src/lib/payments/customer-payment.ts`
- `PROJECT_PROGRESS.md`

#### Validation
- ESLint: passed.
- TypeScript (`tsc --noEmit --incremental false`): passed.
- Prisma schema validation: passed.
- Read-only Prisma `SELECT 1` connection to the configured Aiven database: passed; no database rows were changed.
- QA runner syntax and `git diff --check`: passed.
- Clean production build: passed; compiled in 21.2 seconds, TypeScript in 65 seconds, and all 49 static pages generated successfully.
- Database-mutating Stage 8 integration tests: not run, to protect the non-local Aiven database.

### Follow-up - Prisma connection-pool timeout
- Investigated the reported `PrismaClientKnownRequestError` while loading the homepage. The Aiven server reported 2 active connections against a 46-connection maximum, so the server-wide connection ceiling was not reached during diagnosis.
- Capped Prisma's per-process pool at 5 connections in development and 1 in production by default, with validated `PRISMA_CONNECTION_LIMIT` overrides. Set the pool wait timeout to 20 seconds by default, also overridable through `PRISMA_POOL_TIMEOUT_SECONDS`.
- Updated `.env.example` with optional pool settings and guidance to keep the Vercel default at one connection per serverless instance.

#### Validation
- TypeScript check: passed.
- Prisma client lint: passed.
- Read-only Prisma `SELECT 1` against the configured Aiven database using the bounded pool: passed.
- Restarted the local Next.js development server to replace the already-instantiated global Prisma client. The homepage returned HTTP 200 on four consecutive post-restart requests, and server logs contained no Prisma pool-timeout error.
- No migration or database writes were performed.

### Follow-up - customer bank-transfer instructions
- Added server-only configuration for the bank name, account holder, and account number; the confirmed BCA details are stored in the gitignored local `.env`, not in source files.
- Customer reservation details display the transfer account and server-calculated reservation amount immediately when Transfer Bank is selected, and continue showing the instructions for a pending transfer.
- Customer transfer payment creation is rejected with a clear configuration error when bank details are missing.
- Manual transfers remain `PENDING` until funds are verified; selecting the method or viewing the account does not mark the reservation as paid.
- Production Vercel must be configured with `BANK_TRANSFER_BANK_NAME`, `BANK_TRANSFER_ACCOUNT_NAME`, and `BANK_TRANSFER_ACCOUNT_NUMBER`.

### Follow-up - customer booking cancellation and ZIFI branding
- Added a same-origin, owner-authorized cancellation endpoint for authenticated customers and guest reservation holders.
- Customers can cancel pending or confirmed reservations from reservation history or the reservation detail page. Pending manual payments are cancelled atomically with payment-history and audit records.
- Cancellation is rejected after check-in/check-out, for already-paid reservations awaiting a staff refund, and while a legacy Midtrans payment is still pending. Repeating an already-completed cancellation is safe.
- Added regression cases for role/origin restrictions, owner cancellation, idempotency, and cancellation of pending payment records. Database-mutating QA remains unrun because configured `DATABASE_URL` targets Aiven rather than the runner's explicitly allowed local database.
- Rebranded customer, staff, and dashboard page labels and metadata from VELORA to ZIFI. Renamed the local hero image to `zifi-hotel-hero.webp`; retained the existing guest-cookie prefix to avoid invalidating active guest reservation sessions.

#### Validation
- ESLint on changed application and QA files: passed.
- TypeScript (`tsc --noEmit --incremental false`): passed.
- Production build (`npm run build`): passed; the cancellation endpoint was included in the generated route table.
- Production smoke tests: `/`, `/gallery`, and `/images/zifi-hotel-hero.webp` returned HTTP 200.
- QA runner syntax and `git diff --check`: passed.
- Confirmed no VELORA text remains in visible app source; retained only the legacy guest-cookie prefix for compatibility.
- Database-mutating cancellation integration tests were not run because `.env` targets Aiven, not the runner's permitted local database.

#### Files changed in this follow-up
- `app/api/hotel/reservations/[id]/cancel/route.ts`
- `app/page.tsx`
- `app/layout.tsx`
- `app/gallery/page.tsx`
- `app/facilities/page.tsx`
- `app/reservations/[id]/page.tsx`
- `app/error.tsx`
- `app/reservations/error.tsx`
- `src/components/customer-reservations.tsx`
- `src/components/public/site-navigation.tsx`
- `src/components/public/site-footer.tsx`
- `src/components/auth/auth-page-shell.tsx`
- `src/components/dashboard/header.tsx`
- `src/components/dashboard/sidebar.tsx`
- `scripts/qa-stage8.mjs`
- `public/images/zifi-hotel-hero.webp` (renamed from previous hero asset)

### Deployment preparation - remove broken payment merge
- Found committed Git conflict markers in 15 source/configuration files on `main`; `git status` was clean, but TypeScript reported merge-marker errors.
- Reverted the faulty merge to the verified manual-payment version, restoring the ZIFI branding, cancellation flow, and bank-transfer configuration while removing the conflicting demo/Midtrans payment implementation.
- No local `.env` values were staged or changed. The valid `.env.example` contains placeholders only.

#### Validation
- No conflict markers remain in tracked files.
- ESLint: passed.
- TypeScript (`tsc --noEmit --incremental false`): passed.
- Production build (`npm run build`): passed; 49 static pages generated.
- Database-mutating QA was not run because `.env` points to Aiven rather than the permitted local QA database.

### Follow-up - supplied ZIFI Hotel & Suites logo
- Optimized the supplied logo to `public/images/zifi-logo.webp` and reused it across the public navigation, footer, dashboard sidebar, authentication header, and error screens.
- Added a shared responsive `BrandLogo` component.

#### Validation
- ESLint: passed.
- TypeScript (`tsc --noEmit --incremental false`): passed.
- Production build (`npm run build`): passed.
- Production browser smoke test displayed the new logo on the home page; the logo asset returned HTTP 200.
