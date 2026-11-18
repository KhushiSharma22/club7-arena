# Club 7 Arena

Next.js website with venue-managed slot inventory, Razorpay checkout and a staff enquiry inbox. Changes made on 18 November 2026 are local only; the public Vercel presentation has not been deployed or switched over.

## Local backend

Use Node 22 or newer. Install with `npm ci`, copy `.env.example` to `.env.local`, and supply the server-side Razorpay test key ID, API secret and a separate webhook secret. Keep `RAZORPAY_ALLOW_LIVE=false`. Never prefix a secret with `NEXT_PUBLIC_`.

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

Refund amounts are recorded and flagged for review. Cancelling a booking releases the slot but does not initiate a refund. Process refunds in Razorpay and reconcile the payment. Existing legacy manual requests can still be approved and marked paid offline; online bookings cannot be manually marked paid or approved around verification.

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

17 tests cover authentication, repeating schedules, shared-resource time overlaps, duplicate/stale/capacity rejection, checkout holds/expiry, payment signatures/amounts, order retry recovery, webhook replay/out-of-order events, late captures/refunds, and structured form validation/idempotency/staff edits.

For the isolated local test setup only:

```sh
node --env-file=.env.local --import tsx scripts/seed-test-slots.ts
node --env-file=.env.local --import tsx scripts/backend-smoke.ts
```

The HTTP smoke test checks all five forms in the inbox, staff authentication/authorization and origin guards, notes/version conflicts, and simultaneous cricket/football booking attempts on the same turf. Exactly one request wins, both sports hide that interval, and cancellation restores both. Synthetic data is retained only in the backend-test database.

## Existing client presentation

`CLUB7_PREVIEW_MODE=1` keeps SQLite APIs/staff access disabled and enquiry forms on WhatsApp. `CLUB7_BOOKING_MODE=whatsapp` selects the temporary preferred-time enquiry flow. With the backend enabled, even that manual slot-enquiry form saves to the staff inbox. These switches are read at build time for marketing pages, so rebuild when changing modes. The existing public Vercel site remains in its presentation mode until an explicitly authorized launch.
