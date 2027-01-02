# C&I Media — website

Marketing site for **C&I Media**, a done-for-you YouTube agency for coaches, consultants and founders.
One video a week: ideation, scripting, editing, thumbnails, SEO and posting. The client only records.

The site is plain HTML, CSS and JavaScript. No framework, no build step, no dependencies to install.

## Files

| File | What it is |
|---|---|
| `index.html` | The whole site, one page. Copy, structure, meta tags and JSON-LD live here. |
| `styles.css` | Design tokens, layout, components and the responsive breakpoints. |
| `script.js` | Small interactions: nav, reveals, process rail, video playlist, FAQ, form. |
| `privacy-policy.html`, `terms.html`, `sms-opt-in.html` | Legal pages, linked from the "Legal" column in every footer. They share `legal.css`. |
| `video-ideas-david-parrottino.html` | Client-specific page: top 3 video ideas for David Parrottino. Not linked from the site and marked `noindex`; share the URL directly. Styled by `ideas.css`. |
| `hello-*.html` (standard) | Personal pages for leads, 7 slides, `noindex`: "We studied N videos" with the lead's profile picture, topic map, title-word map, title formats, process, videos we've made, and a Calendly calendar (a booking goes to `booked.html`). Built from the template in `niche site runs/template/` (outside this repo), so change the design there and rebuild, not in one page. Data per niche: `assets/clients/<key>-{outliers,topics,words,formats}.js`. Older pages, such as `hello-daniel.html`, still use the 10-slide version. |
| `hello-daniel.html` | Client story page (draft): a personal note told one full-screen scene at a time ("Hello, Daniel." → "I saw your video" → … → book a call). Not linked from the site and marked `noindex`. For a new client, copy it to `hello-<firstname>.html` and change everything marked ✎. Runs on `story.css` and `story.js`; the markup conventions (`data-in`, `data-words`, `data-draw`, `data-wait`, …) are explained at the top of `story.js`. Add `#<scene-id>` to the URL to open a given scene. |
| `hello-adam.html` | Client story page for Adam Saltarelli (Local SEO niche), built from `hello-daniel.html`. Research data in `assets/clients/adam-outliers.js` (513 videos from 11 local SEO channels, titles only). Not linked from the site and marked `noindex`. |
| `hello-jeff.html` | Client story page for Jeff (Home Service Marketing niche), SEO Guru Atlanta, built from `hello-daniel.html`. Research data in `assets/clients/jeff-outliers.js` (600 videos from 18 home service marketing channels, titles only). Not linked from the site and marked `noindex`. |
| `hello-gianluca.html` | Client story page for Gianluca Giuliani (AI for Business niche), Living Off AI, built from `hello-daniel.html`. Research data in `assets/clients/gianluca-outliers.js` (539 videos from 12 AI-for-business channels, titles only). Not linked from the site and marked `noindex`. |
| `hello-matt.html` | Client story page for Matt Woodward (SEO niche), Search Logistics, built from `hello-daniel.html`. Research data in `assets/clients/matt-outliers.js` (562 videos from 14 SEO channels, titles only). Not linked from the site and marked `noindex`. |
| `hello-ink.html` | Client story page for Ink Digital (SEO niche; travel, hospitality and B2B brands), built from `hello-daniel.html`. Research data in `assets/clients/ink-outliers.js` (503 videos from 13 SEO channels, titles only). Not linked from the site and marked `noindex`. |
| `hello-map-ranking.html` | Client story page for Map Ranking (Local SEO niche; Google Maps rankings for local service businesses and white-label agencies), built from `hello-daniel.html`. Research data in `assets/clients/map-ranking-outliers.js` (532 videos from 12 local SEO channels, titles only). Not linked from the site and marked `noindex`. |
| `hello-jack.html` | Client story page for Jack (Email Marketing niche; Klaviyo for founder-led ecommerce brands), built from `hello-daniel.html`. Research data in `assets/clients/jack-outliers.js` (454 videos from 12 email marketing channels, titles only). Not linked from the site and marked `noindex`. |
| `hello-bsuq.html` | Client story page for Business Start Up Qatar (Business Setup niche; company formation for founders and investors in Qatar / the GCC), built from `hello-daniel.html`. Research data in `assets/clients/bsuq-outliers.js` (308 videos from 11 UAE business setup channels, titles only, paid-ad spikes removed). Not linked from the site and marked `noindex`. |
| `hello-nagarro.html` | Client story page for Nagarro (Enterprise AI niche; digital engineering and AI for enterprise leaders), built from `hello-daniel.html`. Research data in `assets/clients/nagarro-outliers.js` (514 videos from 14 enterprise AI channels, titles only, promoted clips removed). Not linked from the site and marked `noindex`. |
| `hello-<slug>.html` (about 1,450 pages) | Client story pages for the outreach leads, one per YouTube channel, generated in one batch from `hello-daniel.html` across 134 niches. Pages in the same niche share the research data `assets/clients/niche-<niche>-outliers.js` (titles only); a lead whose own videos are in that data has its own `assets/clients/<slug>-outliers.js` without them. Avatars in `assets/clients/<slug>.jpg`. Slide 2 (`#proof`) shows the C&I client closest to the lead's niche (pictures in `assets/clients/case-*.jpg`). Not linked from the site and marked `noindex`. |
| `sms.js` | The SMS opt-in form. It posts to the URL in the form's `data-endpoint` attribute (empty = sends nothing). |
| `robots.txt` | Tells AI crawlers (GPTBot, ClaudeBot, PerplexityBot, CCBot…) and SEO scrapers to stay out. Google, Bing and link-preview bots stay allowed. |
| `vercel.json` | 1) Vercel firewall rule: refuses (403) requests whose user-agent is a known AI crawler, for bots that ignore `robots.txt`. `robots.txt` itself stays reachable. Keep its bot list in step with `robots.txt`. 2) The `/relay/…` routes pass PostHog traffic through our own domain so ad blockers don't drop it. |
| `posthog.js` | PostHog: heatmaps, click maps, scroll maps, session recordings, and scene tracking on story pages. The project token and region are at the top. |

**Analytics:** the end of every page's `<head>` loads two things. Copy both into any new page.

- **PostHog** (`<script src="posthog.js">`) records heatmaps, clicks, scroll depth and session recordings. On story pages, `story.js` fires a `story:scene` event each time a scene comes on screen, and `posthog.js` sends it as `story_scene_viewed` with `story_page`, `scene` (e.g. `03 ideas`), `scene_number`, `furthest_scene_number`, `reached_end` and `move`. The last one of a visit is where the visitor stopped. Typed form text is masked, and the SMS form's personal fields carry `ph-no-capture` so recordings blank them out completely. It doesn't run on localhost. To keep your own visits out of the numbers, open any page once with `?notrack` on each device (undo with `?track`).
- **Vercel Web Analytics** (the two `va` lines) gives cookie-free visitor counts per page. It is on in the Vercel project's **Analytics** tab. It only works on the deployed site, so the script 404s locally and that's harmless.

## Run it locally

Open `index.html` in a browser and it works. For a proper local server (recommended, so the Wistia players load the same way as in production):

```
npx serve .
```

or

```
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deploy

Upload the three files to any static host (Netlify, Vercel, Cloudflare Pages, GitHub Pages, cPanel). There is nothing to compile.
The canonical URL and Open Graph tags in the `<head>` point at `https://c-and-i-media.com/`. Change them if the domain changes.

## Page structure

Sections in order, with the ids the nav links to:

1. `#hero` — headline, hero VSL (Wistia), primary CTA.
2. `#problem` — why short-form content stops working.
3. Shift — the case for long-form YouTube.
4. `#process` — nine steps with a sticky rail that mirrors the card in focus.
5. `#why` — the "one decision" list and the comparison table (DIY, freelancer, agency, C&I Media).
6. `#work` — client channel grid.
7. `#watch` — "watch before you book" objection videos (Wistia playlist).
8. `#faq` — accordion, one item open at a time.
9. Review — social proof.
10. `#contact` — the booking form.

Every nav item, footer link and CTA is an in-page anchor to one of these ids.

## Editing content

All copy is in `index.html`. Some parts have small conventions:

- **Process steps** are `<li class="pstep">` items. Each carries `data-step` (1 to 9) and `data-phase` (0 to 4). The phase number must match a `<li>` in the rail's `#railPhases` list, which is what drives the "Discovery & research … Publish" label on the left.
- **Reveal animation**: add `class="reveal"` to any element and it fades up when scrolled into view.
- **Letter-by-letter paragraphs**: add `data-letters` to a paragraph and it lights up word by word as you reach it.
- **Wistia videos**: each video is a `<wistia-player media-id="…">` element plus a matching `<script src="https://fast.wistia.com/embed/<id>.js">` at the bottom of the file. Add or replace both when you change a video.
- **Comparison table**: plain HTML `<table class="ctable">`. The C&I Media column is marked with `class="is-us"` on its header and cells. The "Swipe to compare" hint is shown on phones only.
- **FAQ**: native `<details class="qa">` elements. The script closes the others when one opens.

## Design tokens

Everything is a CSS custom property at the top of `styles.css`:

| Token | Value | Use |
|---|---|---|
| `--bg` | `#141414` | Page background |
| `--surface` / `--surface-2` | `#1F1F1F` / `#191919` | Cards |
| `--border` | `#363230` | Card and table borders |
| `--text` / `--muted` / `--dim` | `#F2F2F2` / `#B5ADAA` / `#928A87` | Text hierarchy |
| `--accent` | `#EE4452` | Red accent, buttons, active states |
| `--f-display` | Antonio | Headlines (uppercase, solid accent emphasis via `.outline`) |
| `--f-sans` | Plus Jakarta Sans | Body copy |

Fonts load from Google Fonts. Breakpoints are at 1080px, 900px (mobile nav, single-column layouts, slim process rail) and 640px (phone tweaks).

Motion respects `prefers-reduced-motion`. Without JavaScript the page still renders in full, since the reveal styles are gated on a `js` class on `<html>`.

## The process rail

The left rail in `#process` is `position: sticky`. The script picks the card whose centre is nearest a "focus line" (level with the big number on desktop, 42% of the viewport height on phones) and updates the number, the phase name, the phase list and the progress bar. A small dead zone stops it flickering at the switch point. Near the bottom of the grid the browser releases the sticky rail. The focus line stays where the number sat while stuck, so the last cards still activate.

## Contact form

The form validates name and email in the browser and then shows a success message. **It does not send anything yet.** Wire it up in `script.js` under the `contact form` block, where the `TODO` marks the spot. Options include a Calendly redirect, Formspree, Netlify Forms, or your own endpoint.

## Still to do

- Swap the placeholder thumbnails in `#work` for real video stills and link each card to the channel.
- Fill in the social links in the footer (currently `#`).
- Set `data-endpoint` on `#smsForm` in `sms-opt-in.html` (GoHighLevel/Zapier/Make webhook or Formspree; it must allow cross-origin POSTs). The form sends name, email, phone (optional), message, whether the SMS box was ticked, the exact wording of each box that was ticked, timestamps and the page URL. The SMS box and the phone number are optional on purpose (A2P 10DLC: sending the form must never count as SMS consent).
- Have a lawyer review the legal pages before relying on them.
- Add an `og:image` for link previews.
- Point the form at a real endpoint (see above).
