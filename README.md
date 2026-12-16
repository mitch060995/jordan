# Align Tiling website (Jordan McPherson)

Static site (HTML/CSS/JS, no build step).

```
index.html      Home: job-photo hero with a one-off "set-out line", filterable project photos, how-we-work demo, CTA
projects.html   Past projects photo gallery (tap a photo to view full size)
contact.html    Free-quote form with photo attachments (drag & drop, previews, auto-compression)
css/styles.css  All styles
content/        ← all page wording, business details and projects (edited via /admin)
admin/          Website admin (Decap CMS): index.html + config.yml
js/config.js    Technical settings only (form endpoint, image resizing)
functions/      Cloudflare Pages Function: api/quote.js emails quote requests via Resend
js/content.js   Loads /content/*.json into the pages
js/patterns.js  Canvas tile-pattern artwork for the service cards (herringbone, subway, crazy pave, pool mosaic…)
js/main.js      Nav, reveals, project photo viewer, process demo, mobile call bar
images/icons    Home-screen / browser icons (tile logo)
images/projects Past-project photos (a ~700px and ~1400px wide copy of each)
js/contact.js   Quote form logic
```

## Website admin (/admin)
The client logs in at `https://<the-site>/admin` and can change business details, every page's
wording, the quote-form job types, and add/remove/reorder
past projects with photo uploads. Each save commits to GitHub and Cloudflare Pages republishes in about a minute.

**One-time setup:**

- Create a free account at
  [decapbridge.com](https://decapbridge.com), add a site for `mitch060995/jordan` (it asks for a GitHub
  fine-grained token with *Contents: read & write* on this repo), then replace the `backend:` block in
  `admin/config.yml` with the one DecapBridge generates and invite the client by email.

## Hosting (Cloudflare Pages)
1. Cloudflare → *Workers & Pages* → *Create* → *Pages* → *Connect to Git* → pick `mitch060995/jordan`.
2. Build settings: framework preset **None**, build command **empty**, build output directory **`/`**.
   The `functions/` folder is picked up automatically (it powers the quote form at `/api/quote`).
3. *Settings → Variables and Secrets* (Production), then redeploy:
   - `RESEND_API_KEY` (type **Secret**): an API key from resend.com (*API Keys → Create*, "Sending access").
   - `QUOTE_TO`: the email that should receive quotes.
   - `QUOTE_FROM`: e.g. `Align Tiling website <quotes@aligntiling.com.au>`. The domain must be verified in
     Resend (*Domains → Add*, then add the DNS records it shows; one click if the domain is on Cloudflare).
     Until then leave it unset: Resend's test sender only delivers to your own Resend login email.
4. Custom domain: *Custom domains → Set up a domain*.
5. Optional, after the domain is live: Cloudflare dashboard → the domain → *Images → Transformations* →
   enable, then set `imageCdn: "cloudflare"` in `js/config.js` so photos are resized for phones.

## Homepage video options (being chosen)

`video-options.html` links to five versions of the homepage with a full-screen video header
(`home-video-1.html` to `home-video-5.html`): portrait or landscape video, and either
"plays through before you can scroll" or "scroll any time". They are marked noindex.

- Videos: `videos/hero-landscape-hd.mp4` (1920x1080) and `videos/hero-portrait-hd.mp4` (1080x1920), muted H.264, ~12-15 MB each.
  Lighter 720p copies (`hero-landscape.mp4`, `hero-portrait.mp4`, ~3.6 MB) are used on slow connections. `.jpg` stills show while loading.
- Behaviour: `js/video-hero.js`; styles: `css/video-hero.css`.
- The pages are generated from `index.html`: after changing the homepage run
  `python tools/make-video-previews.py` then `python tools/stamp-assets.py`.
- Once the client picks one, make it the real `index.html` and delete the other options.

## Before going live
0. **Business name.** "Align Tiling" is already registered as a company (ALIGN TILING PTY LTD, QLD 4214) and
   there's also Align Tiling Group Pty Ltd (TAS). Jordan should check with ASIC that he can register/trade under
   it before buying domains or printing anything. If not, change the name in the admin (*Business details*),
   in `site.webmanifest`, and in the fallback text of the `.html` files.
1. **Business details** – fill in name, phone, email and area in the admin (*Business details*), or edit
   `content/settings.json`. Also update the name in `site.webmanifest` (home-screen label).
2. **Quote form**
   - Each request is emailed to `QUOTE_TO` with the photos attached; replying goes straight to the customer.
   - If sending ever fails, the visitor is offered a pre-filled email to the business instead.
3. **Photos** – full-size phone photos work, but turn on Cloudflare resizing (Hosting step 5) so pages stay fast.

## Preview tricks
- After changing anything in `css/` or `js/`, run `python tools/stamp-assets.py` so phones load the new files
  instead of a cached old copy (`_headers` also tells Cloudflare to have browsers re-check them).
- Run locally: `python -m http.server 5510` then open http://localhost:5510
- Admin locally: also run `npx decap-server` in this folder, then open http://localhost:5510/admin/
