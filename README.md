# Club 7 Arena

> Current production: https://www.club7.org.in/ on the persistent Hostinger VPS. The older local/launch notes below are historical. Current SEO evidence and owner dependencies are in [docs/seo/01_SEO_EXECUTIVE_SUMMARY.md](docs/seo/01_SEO_EXECUTIVE_SUMMARY.md); deployment does not by itself certify live payment or notification delivery.

Next.js website with venue-managed slot inventory, Razorpay checkout and a staff enquiry inbox. Production preparation includes café ordering, durable email delivery and a persistent VPS deployment package. Check deploy/README.md for current launch requirements; deployment success is verified separately from source/build checks.

## Local backend

Use Node 24 LTS for production. Install with `npm ci`, copy `.env.example` to `.env.local`, and supply the server-side Razorpay test key ID, API secret and a separate webhook secret. Keep `RAZORPAY_ALLOW_LIVE=false`. Never prefix a secret with `NEXT_PUBLIC_`.

Set `APP_ORIGIN` to the exact origin visitors use, including port for localhost. Run:

```sh
npm run build -- --webpack
npm run start -- --hostname 127.0.0.1 --port 3007
```

Local paths: `/play`, `/admin/login`, `/admin`, `/events/birthday`, `/events/corporate`, `/events/tournament`, `/academy`.

The current private `.env.local` selects `.data/backend-test.sqlite`, preserving the original `.data/club7.sqlite`. A generated test staff account is saved privately in `.data/admin-*.txt`; credentials and customer data are ignored by Git. Synthetic sample rates are test data, not approved venue prices.

## Staff setup

```sh
node --env-file=.env.local --import tsx scripts/create-admin.ts staff@example.com
```

A generated password is saved in a mode-600 `.data/admin-*.txt` file. No public signup exists. Additional staff have the same operations role. Store credentials privately. Sessions are HttpOnly, SameSite Strict, 12 hours; HTTPS is required in production.

The dashboard provides booking/payment records, schedule publishing/editing, and **All form enquiries**. The enquiry inbox covers birthday, corporate, tournament, coaching and preferred-slot enquiry forms, with search, type/status filters, pagination, staff notes, follow-up links and stale-edit protection. Follow-up links open drafts; no messages or emails are sent automatically.

## Shared turf inventory

Publish cricket and football offers against the same physical area name, such as `Turf 2`. Case, spaces, underscores and hyphens are normalized (`Turf 2`, `TURF-2`, `turf2` share inventory). Different sports may offer overlapping times; duplicate overlapping offers within one sport/area are skipped.

Any active booking or checkout hold blocks **every overlapping offer on that area**, across sports, dates and durations. Touching end/start boundaries do not overlap. A different turf remains available. SQLite immediate transactions serialize competing reservations; a stale public selection receives HTTP 409. Public inventory refreshes every 15 seconds and on focus/sport/date changes.

## Payments

1. The server checks actual slot price/version, capacity and shared-area availability.
2. A booking is saved with a 15-minute checkout hold and private per-checkout token.
3. The server creates one Razorpay order for the stored INR amount. The browser cannot choose an amount.
4. Checkout success is verified server-side using the stored order ID, HMAC signature, and a fresh provider payment lookup.
5. Only a captured payment confirms the booking. Authorization alone does not confirm it.
6. Expired holds are released on inventory/dashboard/reservation/payment access. No cron is required for availability correctness.
7. A late payment after expiry/cancellation is recorded and flagged for staff review; it cannot take another customer's reservation.

The browser can resume a pending checkout in the same tab session. **Check payment status** and the staff **Check Razorpay status** action recover interrupted callbacks. Failed payments may retry the same provider order while the hold is valid. An uncertain order-creation response deliberately does not create a second order: staff can inspect Razorpay, then link the existing order using its verified booking receipt and amount.

Refund amounts are recorded and flagged for review. Cancelling a booking releases the slot but does not initiate a refund. Process refunds in Razorpay and reconcile the payment. Manual approvals/offline payment marking are disabled. All bookings require verified captured online payment; staff may cancel or reconcile.

## Webhooks — activate only on the future backend host

The endpoint is `POST /api/payments/webhook`. Set its public HTTPS URL in Razorpay Test Mode when a persistent staging/backend host is chosen. Use the **separate** `RAZORPAY_WEBHOOK_SECRET` from the private environment, not the API secret. Subscribe to:

- `payment.captured`
- `payment.authorized`
- `payment.failed`
- `order.paid`
- `refund.processed`

The endpoint verifies the unmodified raw body signature, deduplicates event IDs, fetches the current provider state and handles out-of-order events. This prevents delayed failures from downgrading captured payments. Events for other applications sharing the merchant account are ignored. Webhook registration and delivery are not activated on the public site in this local-only setup.

Enable automatic capture in Razorpay's payment-capture settings before launch. Never fulfil a merely authorized payment. The supplied test key authenticated successfully, and a simulated ₹100 card payment completed through the real Razorpay test checkout and appeared as paid/confirmed in the local dashboard.

Official integration references: [Standard Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps), [Webhook verification](https://razorpay.com/docs/webhooks/validate-test).

## Storage, backup and future hosting

The backend requires a persistent Node server and a single shared SQLite database file. It is not deployable to an ephemeral Vercel filesystem; the guard remains. Use a persistent VPS/container with HTTPS and disk backups, or migrate storage before using multiple serverless instances.

```sh
node --env-file=.env.local --import tsx scripts/backup-db.ts /secure/backup-directory
```

The backup uses SQLite's consistent online backup API and produces private mode-600 files. Copy backups off-host and test restoration. A backup integrity check was run locally. Keep `.data` mounted persistently, for example at `/app/.data` when using the supplied Dockerfile. Docker packaging is provided; no container was deployed.

Before a future launch: choose persistent hosting, configure its exact origin and HTTPS, create real staff accounts, enter approved venue prices/capacities, configure webhook delivery/capture, and complete a staging payment test. Live keys are rejected unless `RAZORPAY_ALLOW_LIVE=true` is explicitly set. No live payment switch is part of this change.

## Verification

```sh
npm run lint
npm test
npm run build -- --webpack
```

40 tests cover authentication, repeating schedules, shared-resource time overlaps, duplicate/stale/capacity rejection, checkout holds/expiry, payment signatures/amounts, order retry recovery, webhook replay/out-of-order events, late captures/refunds, and structured form validation/idempotency/staff edits.

For the isolated local test setup only:

```sh
node --env-file=.env.local --import tsx scripts/seed-test-slots.ts
node --env-file=.env.local --import tsx scripts/backend-smoke.ts
```

The HTTP smoke test checks all five forms in the inbox, staff authentication/authorization and origin guards, notes/version conflicts, and simultaneous cricket/football booking attempts on the same turf. Exactly one request wins, both sports hide that interval, and cancellation restores both. Synthetic data is retained only in the backend-test database.

## Existing client presentation

`CLUB7_PREVIEW_MODE=1` keeps SQLite APIs/staff access disabled and enquiry forms on WhatsApp. `CLUB7_BOOKING_MODE=whatsapp` selects the temporary preferred-time enquiry flow. With the backend enabled, even that manual slot-enquiry form saves to the staff inbox. These switches are read at build time for marketing pages, so rebuild when changing modes. The existing public Vercel site remains in its presentation mode until an explicitly authorized launch.


### Staff workspace

The local admin workspace separates Overview, Bookings & payments, Enquiries, Schedule and Publish slots. Enquiries default to an active queue; closed and spam records remain recoverable in Archive. Staff can add internal notes and an IST follow-up date, find due follow-ups, search/filter all five form types, and update up to 25 selected records together. Bulk changes are transactional and reject stale versions without partially updating a selection. Follow-ups are dashboard reminders, not automatic messages.

Venue setup: Turf 1 is cricket only; Turf 2 offers cricket and football with a shared occupancy lock; Pickleball Court is pickleball only. The publishing form limits area choices by sport, and the server rejects incompatible sport assignments to these configured areas. No opening hours or prices are seeded into the empty staff schedule.


## Events, rates and flexible bookings (local backend)

- **Events** in the admin: create a draft with name, URL, category, summary, details, IST date/time, location, entry information and photographs. Upload a cover and up to 8 gallery images (JPEG/PNG/WebP, max 8 MB per image). Uploads are decoded, orientation corrected, metadata removed and converted to WebP up to 2000 px; SVG and animated uploads are rejected. Images are stored with the persistent SQLite database and included in backups. Draft images and preview pages require a staff session.
- Publish to list an event at `/events` and create `/events/{slug}`. URLs remain stable after creation. Archive to hide an event; existing enquiry records retain its reference and event name. Draft preview links require staff login. Event forms save in **Enquiries → Event enquiry**; tournament events use their own sport/team format. Past events stay viewable but do not accept registrations.
- **Tournaments** in the admin sets the exact players per team for each sport on the general tournament interest form. A tournament event can override this count. Both client and server enforce the configured count, with optimistic concurrency protection on staff edits.
- **Publish slots** creates dated pricing blocks. An optional weekend block price applies on Saturday and Sunday. Publish separate time windows for peak/off-peak rates, or use **Pricing** to apply a new hourly rate to existing availability by date, weekday, time, sport and area. Only complete matching blocks are updated; past or reserved blocks are skipped. Individual block editing remains in Schedule.
- Customers select duration: cricket/football minimum 60 minutes; pickleball minimum 30 minutes; extend by 30 minutes up to 8 hours. Server-generated quotes combine contiguous pricing blocks for the same sport/area, prorate partial blocks, add the total, and use the smallest capacity across the selected period. Missing/closed blocks cannot be crossed. Price/version changes invalidate the quote and require reselection.
- A booking stores its own actual start/end and area, so the shared Turf 2 lock covers the **entire duration**, including partial blocks. Adjacent reservations may use different portions of the same pricing block. Reservation transactions serialize competing bookings across cricket and football. Prices of existing reservations are never changed by repricing.
- Manual approval and offline payment marking have been removed. Verified captured Razorpay payment is the only automatic booking confirmation path. Admin may cancel or reconcile payment status; a payment review flag still requires staff investigation.

Owner WhatsApp alerts were explicitly deferred pending confirmation of the Business API provider. No automated WhatsApp sending has been enabled. Customer email confirmations use the Resend transactional email integration described below.

Validation: unit/integration tests cover multi-rate 90/120-minute bookings, partial-block adjacency, shared-turf locks, minimum duration, gaps/capacity/stale prices, weekend/bulk rates, event visibility/concurrency and global/per-event player rules. Local HTTP checks exercise authenticated image upload, draft access, publication, event enquiries and a competing mixed-duration booking race. No public production deployment is included.


### Remove or recover an event

In **Admin → Events**, choose **Delete event** and confirm. The event immediately leaves the public listing, its public detail/registration routes return 404, and it moves to **Visibility → Trash**. Enquiries and photos are retained. **Restore as draft** brings it back for staff review without automatically republishing it. Deletion/restoration require staff authentication, same-origin JSON requests and the current event version, and are recorded in the audit log. Deleted URLs remain reserved so restoration does not break existing references.

### Café pre-orders

The online booking flow supports an optional Sip & Bite basket. The venue-supplied menu seeds once (43 entries, including separate hot/cold coffee variants). Admin → Café → Manage menu can add/edit items, set final prices, dietary labels, descriptions and display order, mark items sold out, and remove them from future orders. Removal is soft; historical order snapshots remain intact. The seed does not overwrite staff changes on restart. Prices are treated as final checkout amounts; confirm the venue's tax-inclusive menu before launch.

Customers choose quantities, a requested collection time in 15-minute steps between game start/end, and optional café notes. The server revalidates availability and menu versions, snapshots item names/quantities/prices, and adds the café subtotal to the same Razorpay order as the game. No separate payment is collected. Café is available in online checkout, not the legacy WhatsApp request flow.

Admin → Café → Orders defaults to active paid orders for today, with service-date range, upcoming-week, customer/phone/reference search, status queues and pagination. Only confirmed bookings with verified captured payments and no payment-review flag may progress Queued → Preparing → Ready → Served. Checkout attempts stay in “All, including unpaid”; cancelled/payment-review orders are separated and cannot progress. Cancellations/refunds remain governed by booking/payment review; the café screen does not issue refunds or send automatic messages. Each update checks a version to avoid conflicting staff changes. Orders retain contact info, turf/sport/game times, collection time, requests and a combined payment breakdown. Keep the persistent database and its café tables in the regular backup/restore process.

## December production email integration

The current implementation now has a persistent SQLite email outbox. New verified booking confirmations queue separate customer/owner emails atomically with payment state; repeated callbacks/webhooks do not create additional confirmation jobs. New enquiries queue owner alerts and customer acknowledgements when a customer email was provided. Birthday/corporate/coaching forms now offer optional email. Paid booking cancellation queues cancellation notices; refunds/late captures flag review and suppress unsent stale confirmations. No emails claim an automatic refund. Customer and owner are never combined in one recipient list.

Run `npm run email:worker` alongside the web process using the same database. Email delivery uses Resend over HTTPS. Set `RESEND_API_KEY` (domain-scoped sending key), `EMAIL_FROM=bookings@club7.org.in`, and `OWNER_NOTIFICATION_EMAIL=club7academy@gmail.com` in the private production environment. Keep `EMAIL_ENABLED=false` until domain verification and the controlled owner-only delivery test succeed. Enable the worker only after checking the existing queue; suppress stale pending jobs before the go-live cutoff so historical recipients are never contacted. Resend acceptance is not proof of inbox placement; check provider logs and the owner inbox. For a controlled test, use `RESEND_SMOKE_TO=club7academy@gmail.com npm run email:smoke`; the script refuses other recipients.

Jobs use transactional claims, 3-minute leases, up to eight attempts with exponential backoff, stable Message-ID, and Resend idempotency keys. Failed jobs can be retried in Admin → Email delivery. Resend acceptance is not proof of inbox delivery; check provider events and recipient inbox. Confirmed bookings stay confirmed if email is down. Worker heartbeat and pending/sent/failed/suppressed queues are visible only to signed-in staff. Email messages contain a price snapshot, café items/collection time when present, playing area, IST times and booking reference. No automated WhatsApp messages are enabled.

Deployment package: `deploy/compose.yaml`, `deploy/Caddyfile`, `deploy/README.md`, Dockerfile (Node 24), `/api/health` and `npm run launch:check`. Private `.data/production.env` is ignored and excluded from container context; local `.env.local` keeps test keys. The launch checker prints pass/blockers without credentials. After each production update, confirm VPS health, public DNS/TLS, webhook configuration, and actual provider delivery independently.

### Admin history and retained records

One admin dashboard serves both daily work and history. Overview includes shortcuts to booking history, enquiry archive and café order history. Bookings default to Upcoming; Completed, Cancelled and All history search all retained dates with optional date/payment/sport filters, reference lookup and server pagination (20 per page). Enquiries retain notes when closed and can be reopened from Archive. Café Served history, Cancelled/review and All orders include all dates by default. Booking details open the matching café order by reference. Events have Upcoming, Drafts, Past, Archived, Trash and All saved views, with archive confirmation and restore-to-draft actions. Past-event categorisation does not automatically hide public pages. No customer record retention purge was introduced.

Validation: 43 backend tests pass, including all-time booking search, status queues, literal search/pagination and old served café orders. Archive/reopen and event restore flows verified in an isolated database; 30 history layouts checked at 320–1440px.

## SEO recovery and deployment checks (December 2026)

Current evidence, the client report and owner handover are in [docs/seo/01_SEO_EXECUTIVE_SUMMARY.md](docs/seo/01_SEO_EXECUTIVE_SUMMARY.md). Earlier launch notes above are historical; they do not establish current live payment/email readiness. The persistent production deployment is documented separately.

After building and starting the app, run `npm run seo:check`. Set `SEO_AUDIT_ORIGIN=https://www.club7.org.in` to inspect production; `SEO_AUDIT_OUTPUT` chooses the JSON output file. This read-only gate checks initial HTML, schema/contact consistency, sitemap/index directives, links/fragments/resources, 404s, query canonicals and private API access. A workflow template is provided at `deploy/seo-validation-workflow.yml`; enabling it requires authorised GitHub workflow access.

Venue identity is maintained in `src/lib/business.ts`. Keep the Place ID, real phone, address, hours and official profile accurate. Postal code, coordinates and a public email must be confirmed before adding them. Search Console verification/submission, Google-selected canonicals and Business Profile edits require owner access. The website cannot guarantee Google rankings or indexing.

Optional GA4 is disabled until an approved `NEXT_PUBLIC_GA4_ID` and `NEXT_PUBLIC_ANALYTICS_ENABLED=true` are supplied at build time. Consent is required before loading the tag. Disable GA4 Enhanced Measurement and approve privacy/retention settings before enabling; see `docs/seo/14_SEO_MONITORING_DASHBOARD_SPEC.md`. Names, contact details, query parameters, notes, booking IDs and payment tokens are excluded from the site's event adapter.
