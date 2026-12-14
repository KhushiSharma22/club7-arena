Evidence captured 14 December 2026 (Asia/Kolkata). Production: https://www.club7.org.in/. Public search observations are snapshots, not verified Google ranking reports.

# Search Console and indexing — exact owner handover

## Current access status

No authenticated Search Console property/report was available for this investigation. A supplied verification token has not been received. Domain ownership verification, sitemap submission, URL Inspection, Google-selected canonical, last crawl, manual actions, security and search performance are **unavailable**, not “clear” or “zero”.

## Owner steps

1. Open https://search.google.com/search-console with the client's own Google account.
2. Add a **Domain** property for `club7.org.in` (not a URL/path).
3. Copy the complete Google-provided TXT record to the developer. Do not send a Gmail password.
4. The developer adds that exact TXT record at the authoritative Hostinger DNS zone, preserving A/AAAA/CNAME/MX and existing verification/email TXT records. The record is public verification data, not a Gmail login credential.
5. The owner clicks Verify after Google can see the record. Keep the record for continued verification.
6. In Settings → Users and permissions, the owner can add the developer's confirmed Google address with **Full** access for inspection and indexing requests. Do not guess a developer email.
7. **Owner action:** submit `https://www.club7.org.in/sitemap.xml` in Sitemaps. Current Google help specifies owner permission for that report's submission action; Full access should not be assumed to grant every owner action. Developer can guide the owner; broad ownership is not necessary just to inspect the site.

References: [verification](https://support.google.com/webmasters/answer/9008080), [permissions](https://support.google.com/webmasters/answer/7687615), [sitemap submission](https://support.google.com/webmasters/answer/7451001).

## First inspection checklist

Inspect the homepage, three sport pages, academy and corporate page. Save each exact URL's indexed/live result, page fetch, allowed crawling/indexing, referring sitemap, last crawl, declared canonical, Google-selected canonical and screenshot/HTML where available. Run a live test before requesting indexing if it shows an issue. Make a reasonable initial request after fixing verified problems, not repeated daily requests for the same unchanged URL.

Open Page indexing and inspect exclusions with example URLs. “Discovered — currently not indexed”, “Crawled — currently not indexed”, duplicate/canonical, noindex, blocked robots, server error and soft 404 are different diagnoses requiring different responses. Record the exact reason rather than guessing. Check Manual actions and Security issues separately. Review Crawl stats if available.

For Search results performance export queries, pages, device and country for the available period; use 28-day comparisons only when enough data exists. Separate branded variants (Club 7/Club7 + locality) from non-branded service queries. Do not interpret an empty report as proof of no visits from every channel.

[Google recrawl guidance](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl) confirms that requests do not guarantee inclusion. Discovery/indexing timing and rankings are controlled by Google.

## Optional alternative

URL-prefix verification can use the optional `GOOGLE_SITE_VERIFICATION` build variable. A Domain property verified via DNS covers host/protocol variants and is preferred for this handover. No token should be fabricated or copied from another business.
