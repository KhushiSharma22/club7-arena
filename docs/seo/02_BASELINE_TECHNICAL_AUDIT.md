Evidence captured 14 December 2026 (Asia/Kolkata). Production: https://www.club7.org.in/. Public search observations are snapshots, not verified Google ranking reports.

# Baseline technical audit

## Stack and actual deployment

- Next.js 16.5.1 App Router, React 19.3.1, TypeScript, Tailwind, GSAP and Next Image/Font.
- Hostinger Ubuntu KVM VPS, persistent Node 24 Docker application, Caddy TLS, SQLite volume shared with workers. The production origin is configured in `deploy/Caddyfile`, deployment environment and `src/lib/seo.ts`; it was verified over HTTPS.
- Primary: `https://www.club7.org.in`; apex redirects to www. Vercel `club7-arena-client.vercel.app` is a presentation deployment with noindex, canonical main-domain URLs, crawlable public pages and an empty sitemap inventory.
- Baseline Git branch: `backend/razorpay-admin-2026-11-18`, commit `b822aa5`. Working tree was clean before this assignment. Prior SEO assets existed and were rechecked rather than assumed correct.

## Rendering and route inventory

| Routes | Rendering | Purpose |
|---|---|---|
| `/`, `/academy`, birthday/corporate/tournament, `/location`, `/socials` | Prerendered marketing HTML with interactive client components | Discovery, information and enquiries |
| `/sports/box-cricket`, `/sports/football`, `/sports/pickleball` | Static generation through generateStaticParams | Sport-specific information and booking links |
| `/play` | Request-time rendering + client booking interactions | Actual inventory and checkout |
| `/events`, `/events/[slug]`, `/sitemap.xml` | Request-time Node rendering | Published database events and sitemap |
| `/admin`, `/admin/login`, private API routes | Private/noindex or authenticated JSON | Staff operations |

## Direct evidence

Baseline crawl checked 12 canonical public pages, 32 internal links/fragment targets and 45 rendering/media resources with **0 detected errors**. All public titles/descriptions were unique, one H1 was available before JavaScript, public schemas parsed, and the sitemap listed the same canonical pages. There were no published CMS events to crawl at that moment; event visibility has separate isolated tests.

DNS resolved apex and www to the deployed VPS. No conflicting apex AAAA record was observed. TLS requests succeeded through normal certificate validation. The initial HTTP apex route took two redirects (HTTP apex → HTTPS apex → HTTPS www). HTTPS apex deep links preserved the sport query. A trailing slash redirected to the established no-slash URL. No loops were observed.

Homepage had `index, follow`, no X-Robots-Tag exclusion and a production canonical. `robots.txt` allowed public pages and event media, disallowed admin/API paths and named the live XML sitemap. `/sitemap_index.xml` returned 404: not a defect because a single sitemap is sufficient. Missing public/sport/event routes returned real 404s; private bookings API returned 401. The Googlebot user-agent probe returned 200 but is **not a verified Google-IP crawl**.

No GA4 tag, Google verification meta tag or configured analytics integration was found in source. Absence of a meta tag does not prove absence of DNS-based ownership verification. Authenticated Search Console was unavailable.

Sources of truth: client-confirmed turf rules, existing public venue pages, `business.ts`, CMS events, admin-managed inventory/menu. Environment flags affecting functionality/indexing are documented in `.env.example`; secrets were not printed or included in evidence.

Evidence: [baseline HTTP/DNS/redirects](evidence/baseline-http.json), [full baseline crawl](evidence/baseline-crawl.json). Initial response timings are network samples, not Core Web Vitals.
