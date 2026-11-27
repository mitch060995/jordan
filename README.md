# Align Tiling website (Jordan McPherson)

Static site (HTML/CSS/JS, no build step).

```
index.html      Home: job-photo hero with a one-off "set-out line", services, how-we-work demo, CTA
projects.html   Past projects photo gallery (tap a photo to view full size)
contact.html    Free-quote form with photo attachments (drag & drop, previews, auto-compression)
css/styles.css  All styles
content/        ← all page wording, business details, services and projects (edited via /admin)
admin/          Website admin (Decap CMS): index.html + config.yml
js/config.js    Technical settings only (form endpoint, image CDN)
js/content.js   Loads /content/*.json into the pages
js/patterns.js  Canvas tile-pattern artwork for the service cards (herringbone, subway, crazy pave, pool mosaic…)
js/main.js      Nav, reveals, project photo viewer, process demo, mobile call bar
images/icons    Home-screen / browser icons (tile logo)
images/projects Past-project photos (a ~700px and ~1400px wide copy of each)
js/contact.js   Quote form logic
```

## Website admin (/admin)
The client logs in at `https://<the-site>/admin` and can change business details, every page's
wording, the services cards, which animation scenes show, the quote-form job types, and add/remove/reorder
past projects with photo uploads. Each save commits to GitHub and Netlify republishes in about a minute.

**One-time setup (needs the site on Netlify, connected to this GitHub repo):**

- **Option A: email & password login (best for the client).** Create a free account at
  [decapbridge.com](https://decapbridge.com), add a site for `mitch060995/jordan` (it asks for a GitHub
  fine-grained token with *Contents: read & write* on this repo), then replace the `backend:` block in
  `admin/config.yml` with the one DecapBridge generates and invite the client by email.
- **Option B: GitHub login.** Create a GitHub OAuth app (callback URL `https://api.netlify.com/auth/done`),
  add it in Netlify under *Site configuration → Access & security → OAuth → Install provider → GitHub*,
  and add the client's GitHub account as a collaborator on the repo. `admin/config.yml` already works with this.

## Before going live
0. **Business name.** "Align Tiling" is already registered as a company (ALIGN TILING PTY LTD, QLD 4214) and
   there's also Align Tiling Group Pty Ltd (TAS). Jordan should check with ASIC that he can register/trade under
   it before buying domains or printing anything. If not, change the name in the admin (*Business details*),
   in `site.webmanifest`, and in the fallback text of the `.html` files.
1. **Business details** – fill in name, phone, email and area in the admin (*Business details*), or edit
   `content/settings.json`. Also update the name in `site.webmanifest` (home-screen label).
2. **Quote form**
   - **Netlify:** forms are detected automatically (`data-netlify="true"`), and photos arrive with each
     submission. In Netlify → Forms → Notifications, add an email notification to Jordan's address.
   - **Other host:** create a form endpoint (Formspree, Basin, etc. — file uploads need a plan that supports
     them) and paste the URL into `formEndpoint` in `js/config.js`.
   - If sending ever fails, the visitor is offered a pre-filled email to the business instead.
3. **Photos** – uploaded photos are resized on the fly by Netlify's image CDN, so full-size phone photos are fine.

## Preview tricks
- Run locally: `python -m http.server 5510` then open http://localhost:5510
- Admin locally: also run `npx decap-server` in this folder, then open http://localhost:5510/admin/
