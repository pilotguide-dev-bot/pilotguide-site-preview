# PilotGuide+ website — draft preview (not published)

Static HTML/CSS/JS. No build step, no frameworks, no trackers, no cookies.
Open index.html in a browser to preview (double-click works).

Pages: index.html (home), about.html, support.html (contact), privacy.html, terms.html, app.html (redirects to the App Store), 404.html
Assets: assets/site.css, assets/site.js, assets/fonts (Inter, Space Grotesk, JetBrains Mono, OFL, subset), assets/img (logo and shield from /workspace/brand-logos; briefing, airport and feed screens from /workspace/pg-screenshots; dashboard and profile screens cropped from the public App Store listing screenshots; official App Store badge from developer.apple.com; og-share.png share image)
Screenshots: screenshots-draft/

Changes Dec 16, 2026:
- "Fly. Post. Connect." now shows the community feed (screen-feed.webp).
- Dashboard and profile screens replaced with the App Store listing versions ("Captain", "Delta Victor").
- Route planner coordinates taken from FAA NASR airport data (effective Nov 26, 2026).
- Official Apple "Download on the App Store" badge.
- Open Graph / Twitter share image: assets/img/og-share.png.
- About page added and linked from the footer.
- Amber draft notes removed from privacy and terms.

Before launch:
- Remove <meta name="robots" content="noindex,nofollow"> from each page and replace robots.txt.
- Justin to confirm the legal wording: Apple-only billing, iOS device line, static-site cookies paragraph, and where launch-list emails are stored (still says Shopify).
- Make og:image an absolute https:// URL once the final domain/host is known (relative paths are used for the local preview).
- Briefing and feed screens still come from a preview build with sample data.
