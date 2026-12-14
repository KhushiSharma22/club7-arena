Evidence captured 14 December 2026 (Asia/Kolkata). Production: https://www.club7.org.in/. Public search observations are snapshots, not verified Google ranking reports.

# Validation and deployment readiness

## Reproducible commands

```sh
npm run lint
npx tsc --noEmit
npm test
npm run build
# In another terminal: npm run start -- --hostname 127.0.0.1 --port 3007
npm run seo:check
# Live validation:
SEO_AUDIT_ORIGIN=https://www.club7.org.in npm run seo:check
```

`SEO_AUDIT_OUTPUT` overrides the JSON report path (default `/private/tmp/club7-seo-audit.json`). The gate exits nonzero on detected regressions and reports all findings rather than stopping at the first error. It reads public pages/resources only; it does not submit bookings or forms. Existing CMS events are discovered through the sitemap. For another ProdDock deployment, reuse the checker structure but change its business/route configuration intentionally; do not run Club 7 identity assertions against an unrelated site.

## Coverage

Metadata uniqueness, initial HTML headings, canonical/social URL agreement, business entity/contact consistency, JSON-LD syntax, public noindex/header exclusions, sitemap URL/response correctness, internal links and fragments, referenced CSS/JS/images/video HEAD access, booking query canonicalisation, genuine 404s and unauthenticated admin API rejection.

Unit/integration suite also covers booking duration/rates/shared Turf 2 locks, payment verification/replay handling, café ordering, admin history, enquiry validation, events, outbox and privacy filtering. Browser checks verify real layout/content, media loading and absence of analytics when disabled. No score-only acceptance criterion is used.

A separate database copy in `/private/tmp/club7-recovery-backend-test.sqlite` is used for HTTP form/booking smoke tests. Neither production nor the user's fresh local database receives synthetic bookings/enquiries. Payment charge/refund and real customer notification delivery are outside this SEO test.

## Evidence and honest limits

- `evidence/baseline-crawl.json`: baseline 12 pages / 32 links / 45 resource checks, zero errors.
- `evidence/local-validation.json`: rendered new production build.
- `evidence/validation-results.json`: final lint/types/tests/build, backend/browser and deployment results.
- `evidence/production-validation.json`: final live crawl after deployment.
- Manual GitHub Actions workflow template: `deploy/seo-validation-workflow.yml`. It is not installed under `.github/workflows` and has not been executed on GitHub. Install the template at `.github/workflows/seo-validation.yml` only through a repository maintainer with authorised workflow access. The local npm gate is active now.

The audit checks parseability and selected business invariants, not exhaustive Schema.org semantics or a Google rich-result pass. Authenticated GSC render/indexing and Google Rich Results testing remain owner-side follow-up. No real payment is inferred from API/test success.

## Deployment and rollback

Use the existing Hostinger Compose workflow, preserve private environment/data volumes, take a consistent database backup and tag the old application image. Upload committed source, build, start app/workers, validate Caddy, reload its one-hop redirect and verify HTTPS/deep links. Never remove the data volume or overwrite the payment database for an SEO rollback. Restore prior image/config if health or booking/enquiry smoke checks fail.

Final deployment status is appended after verification; Search Console, Business Profile and analytics account activation remain separate dependencies.

## Local acceptance result

Lint, TypeScript and the production build passed. All 52 unit/integration tests passed. The isolated HTTP smoke test passed all five enquiry types, admin visibility, authentication/origin/stale-edit protection, booking visibility and concurrent shared-turf/cancellation behaviour. Forty-eight route/viewport samples at 320/375/768/1440px found no horizontal overflow or missing/duplicate H1; the corrected home hero and narrow booking page were visually rechecked. These are browser emulation checks, not universal physical-device certification. GA4 stayed disabled with no tag or consent banner on public pages.
