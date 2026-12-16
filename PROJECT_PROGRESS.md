# UPRAK HOTEL - Project Progress

## Current phase

- Stage 8: Testing and Quality Assurance
- Status: Completed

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

## Stage 5 - Backend and CRUD

### Completed
- Added server-side service modules for room data and overlap-safe reservations.
- Added Zod validation and RBAC checks for hotel API routes.
- Added room and room-type CRUD routes.
- Added facility CRUD routes.
- Added customer CRUD routes using the existing `User`/`Customer` relationship.
- Added reservation CRUD/status routes with availability checks and audit logs.
- Added payment creation/status routes with server-calculated reservation amount validation and payment history.
- Added housekeeping task creation/update routes integrated with room status.
- Added availability endpoint for checking occupied periods.
- Replaced room, reservation, customer, and payment dashboard dummy rows with Prisma/MySQL data.
- Replaced customer room and facility public listings with database-backed data.
- Added `Serializable` transaction, pessimistic room lock, and overlapping-period checks for reservations.

### Files changed
- `src/lib/api/authorization.ts`
- `src/lib/hotel/validators.ts`
- `src/lib/hotel/room-service.ts`
- `src/lib/hotel/reservation-service.ts`
- `app/api/hotel/rooms/route.ts`
- `app/api/hotel/rooms/[id]/route.ts`
- `app/api/hotel/room-types/route.ts`
- `app/api/hotel/room-types/[id]/route.ts`
- `app/api/hotel/facilities/route.ts`
- `app/api/hotel/facilities/[id]/route.ts`
- `app/api/hotel/reservations/route.ts`
- `app/api/hotel/reservations/[id]/route.ts`
- `app/api/hotel/availability/route.ts`
- `app/api/hotel/customers/route.ts`
- `app/api/hotel/customers/[id]/route.ts`
- `app/api/hotel/payments/route.ts`
- `app/api/hotel/payments/[id]/route.ts`
- `app/api/hotel/housekeeping/route.ts`
- `app/api/hotel/housekeeping/[id]/route.ts`
- `app/dashboard/page.tsx`
- `app/dashboard/rooms/page.tsx`
- `app/dashboard/reservations/page.tsx`
- `app/dashboard/customers/page.tsx`
- `app/dashboard/payments/page.tsx`
- `app/page.tsx`
- `app/rooms/page.tsx`
- `app/facilities/page.tsx`
- `PROJECT_PROGRESS.md`

### Dependencies added
- No new dependencies.

### Validation
- Stage 5 lint: passed.
- Stage 5 production build: passed.
- Prisma schema validation: passed.
- Temporary staff-authenticated customer creation: passed.
- Temporary reservation creation: passed.
- Double-booking overlap test: rejected with HTTP 409.
- Temporary payment transaction creation: passed.
- Temporary housekeeping task creation: passed.
- Temporary test reservation, customer, staff, payment, housekeeping, and audit records: cleaned.
- Existing seed data was preserved.

### Blockers
- Midtrans Snap/webhook and WhatsApp OTP remain intentionally deferred.
- Report CRUD and voucher/complementary modules remain for later stages.
- Automated API test suite is not yet persisted in the repository.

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

## Stage 7 - WhatsApp OTP

### Completed
- Extended the existing `OtpRequest` model; no duplicate OTP table or authentication system was added.
- Added Meta WhatsApp Cloud API template delivery and a development-only mock provider.
- Added OTP send and verify endpoints with Zod validation and same-origin checks.
- Added six-digit cryptographically random OTPs, stored only as HMAC-SHA256 hashes.
- Added five-minute expiry, 60-second resend cooldown, five attempts per OTP, and hourly phone/IP limits.
- Added transaction locking for issue/verify and one-time OTP consumption within customer registration.
- Updated customer registration UI to require OTP verification; mock codes appear only in development.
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
- Meta WhatsApp Business credentials and an approved OTP template are not configured; no real messages were sent.
- Production must set `OTP_HASH_SECRET`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_OTP_TEMPLATE_NAME`, and `WHATSAPP_API_VERSION` in the deployment environment.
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
- Mock OTP tests passed, including replay prevention and cross-origin rejection.
- Public/authentication pages returned HTTP 200 and had no horizontal overflow at 390px and 1280px.
- ESLint passed.
- Temporary users, customers, rooms, room types, facilities, reservations, payments, housekeeping tasks, audit history, and OTP rows were cleaned after testing.
- Demo accounts were added to the idempotent seed and verified through the login endpoints.

### Remaining blockers
- Real Midtrans Sandbox and WhatsApp Meta credentials remain unavailable; real provider flows cannot be claimed as tested.
- A complete browser role matrix and signed-in dashboard interaction test require seeded staff sessions or browser automation credentials.
- Production Railway/ Vercel configuration and backup procedures remain external deployment work.
