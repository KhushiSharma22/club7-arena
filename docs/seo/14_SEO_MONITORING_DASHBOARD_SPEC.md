Evidence captured 14 December 2026 (Asia/Kolkata). Production: https://www.club7.org.in/. Public search observations are snapshots, not verified Google ranking reports.

# Monitoring dashboard specification — measurement readiness

No external dashboard or scheduled job has been created. This specification can be implemented with owner-approved account access; unavailable metrics are explicitly unavailable.

| Metric | Source / definition | Current baseline | Cadence |
|---|---|---|---|
| Indexed canonical URLs | GSC Page indexing + representative URL Inspection; segment sitemap pages | Unavailable; not zero | Weekly initially |
| Branded impressions/clicks | GSC query filters for Club 7 / Club7 and genuine locality/name variants | Unavailable | 28-day comparisons |
| Non-branded impressions/clicks | GSC relevant sports/coaching/corporate queries excluding branded group | Unavailable | Monthly |
| Search CTR | GSC clicks / impressions; preserve query/device/country context | Unavailable | Monthly |
| Average position | GSC observed average, not a guaranteed single rank | Unavailable | Monthly, contextual |
| Landing page organic visits | Consented GA4 organic sessions by canonical path | Unavailable; no ID/enablement | Monthly |
| Local visibility | GBP Performance search/maps observations; manually recorded locality/device if needed | Public profile exists; performance unavailable | Monthly |
| GBP website clicks | Owner Performance report after official website is set | Unavailable | Monthly |
| Phone / WhatsApp / directions clicks | Allowlisted consented browser events, no destination message/phone value transmitted | Prepared, inactive | Monthly |
| Successful enquiries | `enquiry_submitted` only after a successful server save, segmented by approved form type | Prepared, inactive | Monthly |
| Corporate qualified leads | Staff review of real corporate enquiries; qualifications defined with owner | Attribution unavailable | Monthly |
| Confirmed bookings | Operations database verified payment/confirmed state; optional consented `booking_confirmed` for funnel context | Attribution unavailable | Weekly/monthly |
| Core Web Vitals | GSC/CrUX p75 field LCP, INP, CLS when enough real traffic exists | Unavailable | Monthly |
| Deployment health | `npm run seo:check`, route failures, broken media/links and schemas | Baseline checked, zero detected errors | Every deployment |

## Event/data contract

Only `booking_click`, `whatsapp_click`, `phone_click`, `directions_click`, `enquiry_submitted`, `booking_confirmed` and a sanitised page_view are prepared. Parameters are an allowlisted form type and canonical path; query strings, fragments, emails, phone values, names, notes, booking IDs and payment tokens are not sent. Reference pages are reduced to origins. Admin/API routes are excluded.

Payment attempts/holds are not booking conversions. Client receipt conversion requires confirmed + paid + no payment-review flag. Session-storage receipt dedupe is browser-scoped, not a universal financial reconciliation system. Declined/not-yet-granted consent produces no analytics hits and cannot be treated as zero demand. Browser conversions may be undercounted; the operations database is authoritative for actual booking totals.

Use aggregated exports only in client reports. Do not upload customer data, full URLs with personal parameters or private dashboard screenshots into analytics. Confirm retention/access requirements with the owner before activation.

References: [Enhanced Measurement controls](https://support.google.com/analytics/answer/9216061), [Google consent mode](https://developers.google.com/tag-platform/security/guides/consent).
