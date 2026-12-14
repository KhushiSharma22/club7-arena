Evidence captured 14 December 2026 (Asia/Kolkata). Production: https://www.club7.org.in/. Public search observations are snapshots, not verified Google ranking reports.

# Root-cause analysis and evidence register

A low search position is an observed symptom. It is not sufficient evidence of an indexing failure, penalty, rendering failure or weak backlink profile.

| Priority / ID | Finding and evidence | Classification | Resolution |
|---|---|---|---|
| P0-01 | All 12 public baseline routes return 200; initial H1/content, canonical and metadata present; robots allows public access | Not applicable: no active site-wide blocker observed | Keep the deployment gate; investigate any Google-specific exclusion through GSC |
| P1-01 | Public Maps has no official website link in inspected DOM; accessibility view offers Add website and shows Hudle | Verified but requires external action | Owner adds https://www.club7.org.in/ to the existing profile; check published result |
| P1-02 | Homepage title begins with generic sports terms; H1 contains only the slogan | Verified and fixed | Brand-first title and visible brand/locality in H1; slogan retained |
| P1-03 | site: query returned no results; branded snapshots returned District/Hudle rather than the official domain | Requires additional evidence | GSC URL Inspection and Page indexing must establish indexed state/reason; public query is only a signal |
| P1-04 | No GA4 ID or analytics code in initial source; no Search Console access or verified exports supplied | Verified but requires external action | Consent-first adapter prepared; owner supplies account access/ID and approves enablement |
| P2-01 | Maps shows 121014, District shows 121002 | Verified but requires external action | Confirm postal address with owner; do not guess a postcode for schema |
| P2-02 | Repeated phone/address constants and generic directions query in source | Verified and fixed | Central business module and observed Google Place ID |
| P2-03 | HTTP apex took two redirects | Verified and fixed in deployment configuration | One-hop canonical redirect; retain HTTPS and meaningful paths/query |
| P2-04 | Hero copy starts invisible during entrance animation; decorative video starts on intersection | Verified and fixed in implementation | Immediate first text, responsive preloaded poster, video delayed until after load; reduced-motion/data-saving respected |
| P3-01 | Backlink authority, Google-selected canonical, manual actions/security, CrUX metrics | Requires additional evidence | Obtain authorised reports; do not assign invented scores |

## Discovery → ranking diagnosis

1. **Discovery:** sitemap and internal links exist; actual Google discovery/last crawl unknown.
2. **Crawl:** ordinary HTTP and Googlebot-UA probes succeed; verified Google crawler access unknown.
3. **Rendering:** business information and headings are in initial HTML; Google-rendered screenshot unknown.
4. **Index directives:** no public noindex; private and preview exclusions intentional.
5. **Canonical choice:** declared canonical is correct; Google-selected canonical unknown.
6. **Relevance/authority:** homepage brand signal was weak and public Maps lacked an official-site reference. Their relative contribution to ranking cannot be quantified yet.

A search-engine penalty, “Google distrust”, bad domain history, insufficient word count, sitemap absence and slow LCP are **not confirmed root causes**. Do not present them to the client as established facts.

References: [Google canonical signals](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), [site name guidance](https://developers.google.com/search/docs/appearance/site-names). Evidence files are linked from reports 02, 04 and 08.
