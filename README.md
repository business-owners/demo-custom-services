# Services Site Template — Astro + Pages CMS

A website theme for local home-service businesses (HVAC, roofing, lawn care, and similar trades): services with their own pages, a project gallery, reviews, service-area pages, business hours, trust badges, quote forms and a blog. Pages come with their sections already chosen, and owners edit the words and photos (the **locked layout**). Built with **Astro**, edited through **Pages CMS**, hosted on **Cloudflare Workers**.

The content in this repository is **sample data** for a fictional business, *Summit Ridge Roofing*. Every name, review and address is made up. To set the theme up for a real business, follow **[SETUP.md](SETUP.md)**.

```
Editors use Pages CMS ──► commit to GitHub ──► GitHub Actions builds with Astro ──► deploys to Cloudflare ──► live in ~2 min
```

- **Content** lives in this repository as JSON files (`src/content/`). There is no CMS database or CMS server to host.
- **Pages CMS** (app.pagescms.org) gives editors forms for those files. Its editing screens are defined in `.pages.yml`.
- **Astro** turns the content into static HTML at build time, with optimized responsive images, a sitemap and SEO tags.
- **GitHub Actions** builds the site on every commit and deploys it to **Cloudflare Workers**, which hosts it.
- **AI assistants** (Claude, Codex) can make design and feature changes. They follow the rules in [AGENTS.md](AGENTS.md).

| Guide | For |
|---|---|
| [SETUP.md](SETUP.md) | Setting the theme up for a new business |
| [AGENTS.md](AGENTS.md) | Rules that Claude, Codex and other AI assistants follow (`CLAUDE.md` imports it) |
| [HANDOFF.md](HANDOFF.md) | Moving a site to the business's own GitHub and Cloudflare accounts |

---

## 1. Developer setup

Requires **Node.js 22.23+** (`.node-version` pins 24).

```bash
npm install
npm run dev          # http://localhost:4321 with live reload
```

| Command | What it does |
|---|---|
| `npm run dev` | Local dev server with hot reload. Edit JSON or components and the page updates. |
| `npm run check:cms` | Checks that `.pages.yml` declares every key in every content file, that every image and reference exists, and that the layout mode matches `.pages.yml`. |
| `npm run build` | Runs `check:cms`, then type-checks and builds to `dist/`. This is also what Cloudflare runs. |
| `npm run preview` | Builds, then serves `dist/` in Cloudflare's local runtime. |
| `npm run deploy` | Builds and deploys from your machine (not needed: GitHub Actions deploys every push to `main`). |

### Project map
```
AGENTS.md, CLAUDE.md       instructions for AI assistants (Codex reads AGENTS.md; CLAUDE.md imports it)
SETUP.md, HANDOFF.md       new-client setup; moving a site to the client's accounts
.pages.yml                 CMS forms: collections, fields, media folders   ← developer
src/content/               ALL CONTENT (edited through the CMS)
  services/*.json            one file per service → /services/<slug>/
  offers/*.json              one file per offer → /offers/<slug>/
  projects/*.json            the photo gallery → /projects/
  testimonials/*.json        reviews
  areas/*.json               one file per service area → /areas/<slug>/
  team/*.json                people on the About page
  posts/*.md                 one Markdown file per blog post → /blog/<slug>/
  forms/*.json               one file per form (sent by Formspree)
  custom-pages/*.json        Extra pages → /<slug>/
  pages/*.json               the sections of Home, About, Services, Projects, Areas, Contact, Blog, Privacy
  settings/*.json            business info, hours, announcement bar, look, tracking, developer settings
  cms.ts                     generated from .pages.yml; templates import pages/ and settings/ through it
src/assets/images/         uploaded images (Astro resizes these automatically)
public/images/blog/        images placed inside blog posts (served as uploaded)
src/content.config.ts      content schema and validation (a bad entry fails the build, not the site)
src/lib/data.ts            sorting, relationships, hours, trust badges, section order, structured data
src/components/            header, footer, banner, buttons, form; sections/ holds one component per kind of section
src/layouts/Base.astro     <head>, SEO and social tags, fonts, CSS
src/pages/                 page templates, incl. services/[slug].astro and areas/[slug].astro
src/styles/                CSS (03-tokens.css = spacing; fonts are in astro.config.mjs)
src/lib/brand-colors.mjs   makes the color palette from Settings → Look, menu & footer → Brand colors
public/_redirects, _headers  Cloudflare redirects (old website URLs) and caching
tools/check-cms.mjs        the .pages.yml ↔ content check (and the layout mode check)
tools/layout-mode.mjs      locks or opens a site's page layouts in Pages CMS
```

### What happens when content is missing
The theme is built so editors can leave things empty:
- **No photo:** a plain branded background.
- **No logo:** the business's short name as a wordmark, its last word in the accent color.
- **No link** (empty or `#`): the button or link isn't shown. A section with no buttons shows the quote button and phone number.
- **No projects, reviews, areas or team:** those sections leave themselves out.
- **No hours, rating or badges:** they're left out of the header, footer and trust bar.

In `npm run dev`, empty photo spots show a label describing the photo that belongs there; the live site never shows those labels.

---

## 2. Going live

See [SETUP.md](SETUP.md) for the full checklist. In short:

1. Create a repository from this template (clone with history; see SETUP.md).
2. Add a Cloudflare API token and account ID as GitHub Actions secrets. GitHub then builds and deploys every push to `main` (`.github/workflows/deploy.yml`), and every other branch gets its own preview address (posted on its pull request).
3. Install the **Pages CMS GitHub App** on the repository, and invite editors by email.

The template repository itself runs as a demo site with the `DEMO_SITE` Actions variable turned on, which hides it from search engines and adds a "Demo site" banner. See the end of [SETUP.md](SETUP.md#the-templates-demo-site).

---

## 3. Editor guide

New editors can open **Start here** at the top of Pages CMS for a two-minute guide.

| To… | Go to… |
|---|---|
| Change your phone, email, address or quote button | **Settings → Business info** (every page updates) |
| Change your hours | **Settings → Business hours**: one row per open day |
| Run a promotion across the top of every page | **Settings → Announcement bar**: the text, a link and optional dates |
| Show years in business, licensed and insured, warranty or certification logos | **Settings → Business info → Trust badges** |
| Update your star rating and review count | **Settings → Business info → Review summary** |
| Show a 24/7 emergency badge or a financing line | **Settings → Business info** |
| Add a special or promotion | **Offers → Add an entry**: a badge (like Save $500), the details, an optional end date, and the services it applies to. It disappears the day after it ends. |
| Add a certification, award or brand you install | **Settings → Business info → Trust badges** |
| Add or change a service (creates its page) | **Services → Add an entry**. Turn on *Featured on Home* to show it on the Home page. |
| Add a finished job to the gallery | **Projects → Add an entry**: photos, the date, and the service and area it belongs to |
| Add a review | **Your content → Reviews → Add an entry**. *Featured on Home* shows it on Home; *Service* shows it on that service's page. |
| Add a town you serve (creates its page) | **Service areas → Add an entry**, with a *Region* to group it |
| Change the wording or photos of a page | **Home page**, or **Pages** → the page. Each section is a group, in page order. |
| Take a section off a page for now | Turn off **Show this section** in that section. Everything in it is kept. |
| Add, remove or reorder sections | Ask BusinessOwners.com (sites are locked by default; see SETUP.md → Locked layout) |
| Make a simple new page (Financing, Warranty) | **Pages → Extra pages → Add an entry**. Then link it in **Settings → Look, menu & footer**. |
| Change the menu, footer, logo or colors | **Settings → Look, menu & footer** |
| Write a blog post | **Blog posts → Add an entry**. Turn on *Draft* to save without publishing. |
| Build or change a form | **Forms** → the form → *Fields*. Click **Add** and pick a field type, or drag fields into order. |
| Choose which form a page shows | **Home page → Top of the page** (quote form card), **Pages → Contact page**, or a service's *Quote request section* |
| Update the privacy policy | **Pages → Privacy page** |

After **Save**, the live site updates in about 1–2 minutes. Images can be any size: the site creates web-optimized versions automatically.

**If a save doesn't appear on the site,** the build probably failed validation, for example from an empty required field. Cloudflare keeps the previous version live. The reason is shown in GitHub under the repository's **Actions** tab.

**Good to know:**
- **Buttons without a link are hidden.** If a button doesn't appear, its link field is empty (or `#`). A section with no buttons shows your quote button and phone number.
- **Photos are optional.** Spots without a photo show a plain background.
- **Blog photos:** resize photos to about 1600px wide before adding them inside a post. Cover photos are resized automatically.
- **Undo a mistake:** every save is kept. The developer can restore an earlier version in a minute: Cloudflare → the Worker → Deployments → **Rollback**, or revert the change on GitHub.

### Preview a big change before it goes live

Everyday edits go live when you save, which is usually what you want. For a big change, like rewriting the home page or adding several services at once, you can work on a private copy first and publish everything together:

1. **Start a draft copy.** In Pages CMS, open the repository menu at the top left, type a short name for the change (for example `new-season`) in the branch search box, and click **Create**. You're now editing that copy; the live site doesn't change.
2. **Make your edits and save as usual.** About 2 minutes after each save, the preview address shows the result: `https://new-season-<site name>.<your Cloudflare subdomain>.workers.dev`, or `https://new-season.<preview domain>` if your site has a preview domain. The exact link is in GitHub → **Actions** → the latest run for your branch → *Summary*. Share it with whoever needs to approve the change.
3. **Publish it.** On GitHub, open the repository, click **Compare & pull request** for your branch (or **Pull requests → New pull request**, then pick it), and **Create pull request**. The preview link is posted on it. When it's approved, click **Merge**. The live site updates about 2 minutes later.
4. **Go back to the live copy.** Switch Pages CMS back to `main` in the same menu, and delete the branch on GitHub once it's merged (the pull request has a **Delete branch** button). Its preview is removed automatically.

Tips:
- While a draft is open, keep making urgent everyday edits on `main` as usual. They aren't lost when the draft is published.
- Keep drafts short (days, not weeks). If someone changes the same item on `main` meanwhile, GitHub may ask to resolve a conflict before merging. Ask your developer or AI assistant for help.
- Don't want it after all? Close the pull request, or simply delete the branch. Nothing went live.

---

## 4. Developer tasks

**Add a field to a collection** (for example a warranty length on services):
1. Add it to the schema in `src/content.config.ts` (`warranty: text()`).
2. Add it to the collection's `fields` in `.pages.yml` (`- { name: warranty, label: Warranty, type: string }`).
3. Use it in `src/pages/services/[slug].astro` (`{s.warranty}`).
4. Run `npm run build`. `check:cms` confirms the CMS and the content agree.

**Add a new page:**
1. Create `src/content/pages/<name>.json`.
2. Add a `type: file` entry for it under **Pages** in `.pages.yml`.
3. Run `npm run check:cms`. It adds the page to `src/content/cms.ts` under the entry's `name`.
4. Create `src/pages/<name>.astro`, copying `about.astro` as a starting point, and import the wording with `import { <name> as copy } from '../content/cms';`.
5. Optionally add it to the menu in Settings → Look, menu & footer.

**Add a new collection with its own pages** (for example locations):
1. Make a folder in `src/content/`.
2. Add the collection to `content.config.ts` and `.pages.yml`.
3. Prepare the records in `src/lib/data.ts`.
4. Add `src/pages/locations/[slug].astro` with `getStaticPaths`.

**Change the design:**
- Colors: CMS → Settings → Look, menu & footer → Brand colors. The palette is generated by `src/lib/brand-colors.mjs`.
- Tokens (spacing, radii): `src/styles/03-tokens.css`. Fonts: `fonts` in `astro.config.mjs` (self-hosted, downloaded from Google at build time).
- Component styles: `src/styles/04-components.css`. Classes are BEM.

**Pages CMS rules to remember:** Pages CMS rewrites a file from its `.pages.yml` field list, so every key in a JSON file must be declared there. It also deletes blank fields when it saves, so templates read the Pages and Settings files through the generated `src/content/cms.ts`, which puts them back. `settings.content.merge: true` is enabled as a safety net, and `npm run check:cms` (part of every build) fails if anything is undeclared.

---

## 5. Outside services

| Service | Role |
|---|---|
| GitHub | Stores the code and content; every edit is a commit (full history and undo) |
| Pages CMS | Editing interface (editors are invited by email and don't need GitHub) |
| Cloudflare Workers | Builds and hosts |
| Formspree | The forms (CMS → Forms): the Home quote card, the Contact page and each service's quote section; emails each submission to the business (free plan: 50 a month, no file uploads) |
| Google Fonts | Barlow Condensed and Inter, downloaded at build time and served from the site (visitors never contact Google) |
