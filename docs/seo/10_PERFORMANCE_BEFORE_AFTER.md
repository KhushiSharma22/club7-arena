Evidence captured 14 December 2026 (Asia/Kolkata). Production: https://www.club7.org.in/. Public search observations are snapshots, not verified Google ranking reports.

# Performance measurements and limitations

## What could actually be measured

Normal production HTTPS/DNS and three sequential curl samples per important route were captured before implementation. They record first-byte time including connection/network overhead, HTML download time and payload. Comparable after-deployment samples were recorded using the same Mac/network and script. These are HTTP measurements, **not** Lighthouse, CrUX, LCP or INP scores.

Important routes: homepage, booking and corporate page. Responsive layout checks cover mobile/tablet/desktop separately; a viewport width is not mobile CPU/network emulation.

## Blocked measurement attempts — no fabricated scores

- Lighthouse 13.8.0 was installed in a temporary npm cache, not the application. Its normal launcher first hit restricted macOS temporary-directory access. An explicit isolated profile then failed to expose a debugging port. No Lighthouse performance score was obtained.
- The PageSpeed Insights API returned HTTP 429 (shared project quota exceeded). The response is retained in evidence.
- The available in-app browser's read-only evaluation scope did not expose the Performance API (`performance` was undefined). Consequently it could not provide reliable FCP/LCP/CLS/long-task entries.
- Authenticated Search Console/CrUX field results are unavailable. **LCP, INP, CLS, FCP and TBT remain unavailable**, not zero and not passing.

Evidence: [failed Lighthouse attempts](evidence/performance-before.json), [PageSpeed quota response](evidence/pagespeed-before-home-mobile.json), [HTTP before samples](evidence/http-performance-before.json).

## Implemented performance changes

The hero's existing full poster was used through an unresponsive video poster attribute; decorative video began on intersection and hero copy was intentionally delayed. The new initial visual uses a preloaded responsive Next Image. The video does not start until page load plus a short delay and remains paused offscreen/hidden; reduced motion and data-saving connections retain the poster. Hero headline/supporting text paint immediately. Valuable venue imagery and the video remain available.

Next Font, existing compressed images, reserved media aspect ratios, lazy below-fold media and demand-loaded Razorpay checkout were retained. GA4 is disabled by default, so no new analytics vendor download is introduced for real visitors.

## Required follow-up measurement

Run Lighthouse/PageSpeed mobile and desktop on the same three URLs after access/quota is available. Use the same Lighthouse version/presets, three runs per URL/device, median comparisons, clean profiles and equivalent cache conditions. Save reports and LCP-element/network/long-task details. Do not attribute a single noisy network result to a code improvement.

Targets: p75 field LCP ≤2.5 s, INP ≤200 ms, CLS ≤0.1. Field validation needs sufficient real visits; a synthetic score does not establish Core Web Vitals success. [Google Web Vitals](https://web.dev/articles/vitals).

## Actual before / after — final production release

Three sequential successful HTTPS samples per URL/phase. TTFB includes DNS/connection/TLS/network/server time; this is not a browser mobile/desktop or field measurement. The primary www endpoint was used in both phases.

| URL | Before median TTFB | After median TTFB | Before median HTML | After median HTML |
|---|---:|---:|---:|---:|
| `/` | 106.8 ms | 115.2 ms | 58233 B | 60530 B |
| `/play` | 119.4 ms | 110.3 ms | 33637 B | 34105 B |
| `/events/corporate` | 108.8 ms | 113.8 ms | 57519 B | 58335 B |

Unique JavaScript across all crawled initial HTML pages: **711,549 → 731,708 decoded bytes** across 20 unique scripts. This is an aggregate asset set, not the payload of every individual page or a compressed mobile transfer. The change is **+20,159 bytes**; no JavaScript reduction is claimed. The server gate prevents mounting optional tracking without configuration, but the framework still includes client-module overhead. Further splitting should be judged with real browser profiling before analytics is activated.

The original hero image candidate is 128,472 bytes. The existing optimizer returned 19,917 bytes at width 750/quality 75 and 77,043 bytes at width 1920/quality 75 for the sampler's no-image-format-preference request (JPEG output). These deterministic candidates demonstrate responsive alternatives; they are **not** measured browser transfer or LCP improvements. Real browsers negotiate image formats and DPR-dependent sizes. The new hero now uses responsive image markup/preload instead of only an unresponsive video poster.

No causal speed-up is inferred from small HTTP timing differences. No LCP/INP/CLS/FCP/TBT pass is claimed. The remaining P3 performance work is comparable mobile/desktop Lighthouse plus p75 real-user validation when tools/account data are available.

Evidence: [HTTP after samples](evidence/http-performance-after.json), [asset before](evidence/asset-metrics-before.json), [asset after](evidence/asset-metrics-after.json).
