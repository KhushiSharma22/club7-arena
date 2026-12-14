Evidence captured 14 December 2026 (Asia/Kolkata). Production: https://www.club7.org.in/. Public search observations are snapshots, not verified Google ranking reports.

# Implementation changelog

## Preserved and revalidated

The previous deployment already included unique metadata, canonical URLs, sitemap/robots routes, three sports information pages and event/service schema. These were not newly “recovered” defects in this assignment. Existing URLs, booking logic, physical turf locks, payment verification, café menu/orders and admin record management are preserved.

## Changes in this assignment

| Files | Change / purpose |
|---|---|
| `src/lib/business.ts` | Single verified public venue identity, alternate names, contact, hours, official social link and observed Google Place ID |
| `src/lib/seo.ts`, root layout | Brand-first homepage metadata, shared business schema, official Instagram sameAs, optional verification token |
| `Hero.tsx`, `seo.css` | Visible brand/locality in H1; immediate hero text without redesigning slogan/layout |
| `HeroMedia.tsx` | Preloaded responsive poster; decorative video starts after page load and respects reduced motion/data saving |
| `LocationView.tsx`, `constants.ts`, `venue-map-data.ts` | Consistent directions and phone; exact place reference; accurate Turf 1/Turf 2 description |
| `events/corporate/page.tsx` | More explicit corporate sports intent and useful company/event planning prompts |
| `analytics.ts`, `Analytics.tsx`, `AnalyticsGate.tsx`, submission/receipt components | Optional consent-first, allowlisted anonymous interactions; successful server response/verified receipt triggers only |
| `scripts/seo-audit.mjs`, `seo-audit.ts`, package script | Reusable production-build crawl, internal link/resource/fragment checks, identity, indexability and auth/404 checks |
| `tests/seo-validation.test.ts`, `tests/seo.test.ts` | Parser regression, privacy allowlist, route sanitisation, canonical/entity checks |
| `scripts/backend-smoke.ts` | Existing smoke test updated to use current tournament settings and quote keys, matching current APIs |
| `deploy/Caddyfile` | Direct HTTP apex → canonical HTTPS redirect, preserving path/query |
| `Dockerfile`, Compose, `.env.example` | Safe optional public analytics/verification build configuration; defaults stay off |
| `next.config.ts` | Preview-wide X-Robots-Tag in addition to page noindex |
| `deploy/seo-validation-workflow.yml` | Manually triggered Node 24 build/test/SEO gate with an isolated database; not executed remotely without request |
| `docs/seo/` | Baseline, research, findings, measurement, access instructions and client handover |

No new paid service or runtime dependency was added. Lighthouse was attempted from an ephemeral npm cache; it did not modify application dependencies. No Google profile edit, backlink purchase, GA4 property creation, sitemap submission or real payment is implied by these code changes.
