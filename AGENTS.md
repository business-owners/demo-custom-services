# AGENTS.md — instructions for AI coding assistants

This file is read automatically by Codex and other agents that follow the AGENTS.md convention. Claude Code reads it through `CLAUDE.md`. It is the single source of truth for how to work on this repository. Keep it up to date when the project changes.

## What this is

A website for a local home-service business (HVAC, roofing, lawn care and similar), built from the Services Site Template (`services-01`). When the template is set up for a real business, replace this paragraph with the business's name, trade and service area (see SETUP.md).

While the repository still contains the template's sample content (the fictional "Summit Ridge Roofing"), treat every name, review and address in `src/content/` as placeholder data.

- **Astro** builds a fully static site (no server code, no database).
- **Pages CMS** (app.pagescms.org) lets non-technical editors change content. It edits the JSON files in `src/content/` and commits them straight to `main`.
- **Cloudflare Workers** hosts the site. **GitHub Actions** (`.github/workflows/deploy.yml`) builds and deploys every push to `main`, which goes live in about 2 minutes.

The people asking you for changes are usually business owners, not developers. Explain what you changed in plain language, and say what they should check on the preview.

## The platform (site-platform)

This site runs on **site-platform** (`@business-owners/site-platform`), the shared stack under every custom BusinessOwners site. The site owns everything visible: layouts, components, styles, pages, the content model and `.pages.yml`. The platform owns what keeps it building and deploying, and updates it with one release for every site:

- Astro, Wrangler and the sitemap plugin (don't add them to `package.json`; `site-platform check` fails if you do)
- `.github/workflows/deploy.yml`, `wrangler.jsonc` and `.node-version`: **managed files**, written by `npm run sync`. Never edit them by hand; the build fails if they change.
- `<BaseHead>` (meta tags, social cards, canonical link, analytics, noindex on previews), used in `src/layouts/Base.astro`
- `<Form>` (sending forms), used in `src/components/Form.astro`. **Never write a Formspree address in the code or content**: forms store only the Formspree form ID.
- The Content-Security-Policy, robots.txt, the sitemap and `/site-platform.json`
- `site.platform.json`: the Worker name, the live address (`url`) and any extra sources the policy must allow (`csp`). A script from another site needs its origin in `csp.script`, or the check fails.

Platform updates arrive as pull requests named "Update site-platform to …". Check the preview, then merge.

## Commands

Requires Node 24 (`.node-version`). Run `npm install` first.

| Command | Use |
|---|---|
| `npm run dev` | Dev server at http://localhost:4321 with hot reload |
| `npm run build` | **Run before every commit.** Runs the CMS check, the platform check (`site-platform check`), then the Astro build into `dist/`. The deploy workflow runs exactly this. If it fails here, the deploy fails and the previous version stays live. |
| `npm run check:cms` | Just the `.pages.yml` ↔ content check (fast) |
| `npm run sync` | After a site-platform update or a change to `site.platform.json`: rewrites the managed files |

There is no test suite. Verify by building, then look at the affected pages in the dev server at desktop width and at 375px (phone).

## Project map

```
.pages.yml               Pages CMS config: the editing forms for every content file (lines marked # layout-control: see Locked layout)
src/content/             ALL CONTENT, as JSON (edited by people through the CMS)
  services/*.json          one file per service → /services/<slug>/ (cards on /services/, under Group headings when groups are used, and, when Featured, on Home)
  offers/*.json            specials → /offers/<slug>/ and /offers/; Featured on Home, linked ones on their services, the first featured in the side panel; hidden the day after `ends`
  projects/*.json          the photo gallery (/projects/), linked to a service and an area
  testimonials/*.json      reviews; Featured ones on Home, linked ones on their service's page and first on their area's page
  areas/*.json             service areas → /areas/<slug>/ (a long text page with the sticky SidePanel), grouped by Region
  team/*.json              people on the About page
  posts/*.md               blog posts: YAML frontmatter + Markdown body (the CMS's `body` rich-text field)
  forms/*.json             one file per form (Formspree); pages pick one with their Form field
  custom-pages/*.json      Extra pages: simple pages at /<slug>/
  pages/*.json             the fixed sections of each top-level page (Home, About, Services, Projects, Areas, Contact, Blog, Privacy)
  settings/*.json          site.json (Business info: name, phone, address, quote button, trust badges with certifications and brands, review summary, emergency badge, financing, social), hours.json (Business hours), announcement.json (Announcement bar), look.json (logo, colors, menu, footer), wording.json (Site wording: the small labels used across the site), tracking.json (tracking code), advanced.json (developer settings, NOT in the CMS: time zone, country, currency, bot check key, analytics, layoutMode, googlePlaceId, businessType, checkedFor), help.json (the read-only Start here guide). `site` in data.ts merges site, look, tracking and advanced.
  cms.ts                   GENERATED from .pages.yml: typed, blank-safe access to pages/ and settings/ (import these from here)
src/content.config.ts    Zod schema for the collections; validates content at build time
src/lib/data.ts          Prepares content for templates: sorting, relationships (service ↔ projects, reviews, areas), hours rows and Google's opening hours, trust badges, review summary, the announcement's dates, section order (sectionOrder), LocalBusiness structured data
src/lib/images.ts        Resolves CMS image paths to optimizable Astro images
src/lib/blog.ts          Splits posts into list pages (/blog/, /blog/page/2/, …)
src/lib/brand-colors.mjs Makes the color palette from Settings → Look, menu & footer → Brand colors (served as virtual:brand-colors.css)
src/components/*.astro   SiteHeader (announcement bar, menu, phone, quote button), SiteFooter (+ the phone Call/quote bar), Wordmark (the name as a text logo), Banner (top of every page), Buttons, Icon, Stars, HoursTable, Photo, Form, PostCard, BlogList, SocialLinks
src/components/sections/ One component per kind of section (TextPhoto, ServiceCards, Reasons, CallBand, Reviews, ProjectGrid, AreaList, Faq, Checklist, TeamGrid, QuoteSection, Closing, TrustBar) and ExtraSections, which renders a More sections list
src/layouts/Base.astro   <head>, SEO and social tags, fonts, CSS imports, site script
src/pages/               Page templates (robots.txt comes from the platform); services/, areas/[slug].astro and [slug].astro (Extra pages) generate one page per entry
src/scripts/site.js      All browser JavaScript (vanilla): header menu, forms
src/styles/              01-reset, 02-layout, 03-tokens, 04-components, 05-base
src/assets/images/       Images uploaded through the CMS (Astro resizes them at build time)
public/_redirects        Cloudflare redirects (old website URLs)
public/_headers          Cloudflare response and cache headers
tools/check-cms.mjs      The CMS consistency check run by `npm run build` (also checks the layout mode)
tools/layout-mode.mjs    Locks or opens a site's page layouts in Pages CMS (see Locked layout)
tools/migrate-content.mjs  One-time content changes a template update needs (run after merging the template; SETUP.md)
wrangler.jsonc           Cloudflare Worker config (static assets from ./dist)
.github/workflows/deploy.yml  Builds and deploys to Cloudflare (main → live; any other branch → its own Worker Preview via `wrangler preview`, posted on its pull request; deleted with the branch)
```

## Rules that matter most

### 1. Every content field lives in four places. Keep them in sync.

Pages CMS **rewrites a whole JSON file from the field list in `.pages.yml`** whenever someone saves. A key in a JSON file that isn't declared in `.pages.yml` will be silently deleted on the next save. Adding or renaming a field therefore means changing all of these:

1. The JSON content files in `src/content/…`
2. `.pages.yml`: the field, with a clear `label` and, where useful, a `description` written for a non-technical editor
3. `src/content.config.ts` (for collections: services, projects, testimonials, areas, team, custom pages, forms). Use the `text()` / `flag()` / `num()` / `list()` helpers so missing or empty values get safe defaults.
4. The template that displays it (and `src/lib/data.ts` if it needs sorting, defaults or derived values)

`npm run check:cms` (part of `npm run build`) fails if any JSON key is undeclared in `.pages.yml`, if a required field is empty, if a `select` value isn't allowed, or if an image path points at a file that doesn't exist. Never weaken or skip this check to make a build pass; fix the content or the config instead.

One thing is a warning on purpose: a **link to an entry that no longer exists** (a project pointing at a deleted service). Pages CMS lets an owner delete or rename an entry others link to, and failing the build for it would stop every later save from publishing with nothing to tell them. So the check names the broken link and carries on, and code must skip a link it can't follow: `findService`, `findArea` and `findForm` in `data.ts` return nothing for one, and templates leave that part out. (site-platform's own check does the same from 0.5.0; on an older version it still stops the build.)

Templates must cope with empty fields. Editors leave fields blank, so render a sensible fallback or nothing at all.

**Pages CMS deletes blank fields when it saves** (empty text, empty lists, empty groups). So never import a JSON file from `src/content/pages/` or `src/content/settings/` directly: import it from `src/content/cms.ts` (`import { home as copy } from '../content/cms';`). `tools/check-cms.mjs` generates that file from `.pages.yml` before every build and `npm run dev`. It restores deleted fields as empty values (`''`, `[]`, `0`/`false` or the field's `default`) and types each file from the CMS fields. A new `type: file` entry in `.pages.yml` under those folders appears there automatically. Don't edit `cms.ts` by hand. Collections (services, projects, …) get the same protection from the `text()` / `list()` defaults in `src/content.config.ts`.

### 2. Content belongs in the CMS, not in templates. Write the CMS for business owners.

Editors are business owners, not developers. In `.pages.yml`: every field has a plain-English `label` (no field names like eyebrow or slug); technical settings are labeled "Advanced: …" and sit at the end; the sidebar reads Start here → Pages (Home to Privacy, in the site menu's order) → Your content (Services, Service areas, Projects, Reviews, Offers, Team, Blog posts, Forms) → Settings. Sidebar names are for owners: the group is *Your content*, not Collections, and *Reviews* is the `testimonials` collection. A label can change freely; a collection's `name` and folder never do, because the links between entries and Pages CMS's own addresses use them. `src/content/settings/help.json` is the read-only *Start here* guide: update it when the editing workflow changes. Build for every business, not this one.

Wording, names, dates, links, photos and lists go in `src/content/` and are editable through `.pages.yml`. Don't hard-code content that an editor would expect to change. When you add a new page, add its JSON file under `src/content/pages/` and a `type: file` entry for it in `.pages.yml`.

This code is a **template shared by many businesses** (different trades, sizes and service areas), and client sites pull template updates with `git merge upstream/main` (SETUP.md). So:
- **No trade or business in code.** Wording that changes from business to business lives in the CMS. Generic words in templates (Services, Projects, Call us) are fine; "roof" or a town name is not.
- **Small labels live in Site wording.** A label the visitor reads that isn't part of one page's content (the words above the phone number, "View service", the footer headings, the Page not found text) is a field in Settings → Site wording (`settings/wording.json`), read as `wording` from `cms.ts`. Each field has a neutral `default` in `.pages.yml`, which `cms.ts` uses when the box is empty, so never repeat the wording as a fallback in a template. A label with a name in it uses a token (`{service}`, `{area}`, `{offer}`, `{years}`) filled by `fillText()` from `data.ts`. Don't lowercase or otherwise restyle a name the owner typed. A heading that belongs to one page goes on that page instead. Words only a screen reader says (an `aria-label`, the skip link) are wording too: they sit in the last group, *Advanced: words read aloud by screen readers* (`wording.spoken`). The `cms-coverage.mjs` script in site-platform's `website-standard` skill lists wording that is still written in code.
- **Business details in text.** `{name}`, `{phone}`, `{city}` and `{email}` typed into any text are filled from Settings → Business info: `fillBusiness()` in `cms.ts` does it for every Pages file and for the Business hours, Announcement, Look and Site wording settings, and `load()` in `data.ts` for the collections. Links are left as typed (`Buttons.astro` turns `tel:{phone}` into digits), and so is a blog post's article. Don't add another way to insert the phone number, and when a new settings file holds text a visitor reads, add it to `TOKEN_SETTINGS` in `tools/check-cms.mjs`.
- **Shared CMS fields come from the platform.** The components between the `BEGIN site-platform components` and `END` lines in `.pages.yml` are written by `npm run sync`; never edit them. Use them rather than defining your own: `seo` (fixed pages: the Google description is required, 70 to 160 characters), `photo`, `photoAlt`, `link` (every link a client types), `webAddress`, `email`. The template's own components sit below the END line. `seoOptional` is the one that looks like a duplicate: the same limits, but optional, for pages a client adds (services, areas, Extra pages), which fall back to their name and summary.
- **Photo descriptions.** A photo that shows something (beside text, at the top of an Extra page, a post's cover) has a `photoAlt` field right after it, passed to `Photo` as `alt`. A photo behind a heading or on a card next to its title is decoration and keeps an empty `alt`.
- **Zero, one or many.** Every list (services, projects, reviews, areas, team, questions, hours) must look intentional when it's empty: leave the section out, or show the page's empty-state message. Never render a heading over nothing.
- **Locked layout (the default).** Every page is a fixed stack of named sections: a group per section in `.pages.yml` (components `textPhoto`, `heading`, `headingOnly`, `reasons`, `faq`, `callBand`, `closing`, each starting with the shared `show` switch; `headingOnly` is for sections that show a link or the rating where the text under the heading would go). The page template renders them in `sectionOrder(defaults, copy.layout)` order and skips ones switched off. Two fields per page are layout controls, on lines ending in `# layout-control`: `layout` (Advanced: section order) and `extraSections` (More sections: the `sections` block component, rendered by `ExtraSections.astro`). On a locked site (`layoutMode: locked` in `settings/advanced.json`) they're `hidden: true`, so the client edits words, photos and Show switches but can't add, remove or reorder sections; Pages CMS keeps hidden values on save. `node tools/layout-mode.mjs locked|open` switches a site, and `check-cms` fails when the lines don't match the mode. Never edit those lines by hand, and keep each layout-control field on one line (`- { … }  # layout-control`).
- **A new section on a page:** add its group to that page's fields in `.pages.yml`, add its key to the page's `layout` options and to the defaults in the page template, and render it in the template's `switch`. A new kind of More section: a block in the `sections` component (starting with `hidden`) plus a case in `ExtraSections.astro`. Collections load More sections through `extraSections()` in `data.ts`, so blanks are safe. Extra page addresses the site already uses are refused (`TAKEN` in `data.ts`).
- **Business-specific features become generic ones.** If a client needs something only they use, do it in their content, or ask before adding code: code changes in a client repo make template updates harder to merge.

### 3. Work on a branch, not on `main`.

`main` is the live site. Make changes on a branch and open a pull request; the deploy workflow posts a preview link on it so the change can be checked before merging. Don't change the workflow or its secrets unless asked. Before you start, pull the latest `main`: editors commit content changes through the CMS at any time, and you must not overwrite them. Never force-push. Never rewrite history on `main`.

### 4. Protect customers' information.

Testimonials name real customers. Publish only what the business has permission to use (first name and last initial is the usual choice), and never copy form submissions or customer details into the repository, issues, logs or sample data.

## Code conventions

- **Plain stack.** Astro components, plain CSS, vanilla JavaScript. Do not add Tailwind, React/Vue/Svelte, CSS frameworks, UI libraries or analytics without being asked. Avoid new npm dependencies when a few lines of code will do.
- **CSS:**
  - **Colors come from the CMS.** Editors pick three brand colors (Settings → Look, menu & footer → Brand colors, `settings/look.json`), and `src/lib/brand-colors.mjs` generates every shade as custom properties: `--brand-dark` (+ `-raised`, `-hover`, `-lift`, `-deep`, `-rgb`), `--brand-light` (+ `-raised`), `--accent` (+ `-hover`, `-soft`, `-rgb`), `--ink`, `--line`, `--text-muted`, `--text-on-dark-*` and so on. Use these variables. Never write raw color values (except white and translucent white), or the site stops following the client's colors. For a translucent brand color use `rgb(var(--brand-dark-rgb) / 0.5)`. Spacing and radii are in `src/styles/03-tokens.css`.
  - **Fonts** are set under `fonts` in `astro.config.mjs` and self-hosted: Astro downloads them at build time and `<Font>` in `Base.astro` loads and preloads them. Use `var(--font-display)` (headings) and `var(--font-body)`. Don't link Google Fonts or another font service directly.
  - **Contrast (WCAG AA):** small text needs 4.5:1 against its background. The generated text colors are already checked; keep each one on the kind of background it's made for.
    - For accent-colored text use `var(--accent-fg)`: `--accent-text` on light sections, `--accent-on-dark` inside dark ones (`.section--dark`, hero, CTA band and footer set it). Plain `--accent` is for lines, borders and large shapes.
    - For accent fills (buttons, badges) use `background: var(--accent-strong); color: var(--on-accent);`. The text is white or dark depending on the accent.
  - **Naming:** class names are BEM: `.block`, `.block__element`, `.block--modifier` (for example `.review`, `.review__name`, `.review--featured`).
  - **Where styles go:** component styles live in `src/styles/04-components.css`, grouped under `/* ---------- name ---------- */` headings. Native CSS nesting and media queries (`@media (width < 960px)`) are used inside rules.
- **Page structure:** every full-width band is
  ```html
  <section class="section" data-athlete-element="section">
    <div data-athlete-element="container">…</div>
  </section>
  ```
  `data-athlete-element="section|container"` provides the gutters and the max content width (`02-layout.css`). Section modifiers: `section--dark`, `section--tight`, `section--flush-top`.
- **Images:** use the `Photo` component (or `resolveImage` from `src/lib/images.ts`) so images are resized and served responsively. CMS images live in `src/assets/images/`; don't put them in `public/`.
  - An empty photo shows a labelled placeholder only in `npm run dev`. The live site shows a plain branded background, or nothing for `optional` photos and logos. Never let placeholder text reach the live site.
- **Addresses come from file names.** A service, area, offer, blog post or Extra page is at its file's name (`fileName()` in `data.ts`; a post's leading date is left out), unless its *Advanced: page address* box is filled. Pages CMS names the file when the entry is added and keeps it, so changing a title never moves a page. Entries are also identified by file name (`id`), which is what the links between them hold. Never build an address from a title.
- **One address each:** two services, areas, offers, posts or Extra pages that would land on the same address stop the build with a plain message (`uniqueAddresses` in `data.ts`), because one would silently replace the other.
- **Links from the CMS:** pass URLs through `realLink()` (`src/lib/data.ts`). An empty URL or `#` means "no link yet", and the button or link must not render. `Buttons.astro` already does this.
- **Security policy:** `astro.config.mjs` sets a Content-Security-Policy that only allows this site plus Cloudflare Web Analytics, Cloudflare Turnstile and Formspree (the forms).
  - When adding an embed, script, font or image from another domain, add that domain to the matching directive, or the browser will block it.
  - Never add `'unsafe-inline'` or `'unsafe-eval'`. Never add inline event handlers (`onclick="…"`); use `src/scripts/site.js`.
  - Response headers (frame blocking, HSTS, caching) are in `public/_headers`.
  - **Custom code:** Settings → Advanced → *Tracking code* (`settings/tracking.json`: `headCode`, `bodyCode`) lets the client paste tag manager or tracking snippets, output as-is at the top of `<head>` and `<body>` in `Base.astro`. While either has code, `astro.config.mjs` leaves the Content-Security-Policy out entirely, because tag managers load scripts from anywhere. Tell the client when a request would rely on the policy. Don't move code the client controls into templates.
- **Blog:** posts render through `render()` in `src/pages/blog/[slug].astro`, styled by `.prose`. Drafts (`draft: true`) must never be published, so filter them in `src/lib/data.ts`, not in templates. Images inside posts live in `public/images/blog/` and aren't optimized; cover photos go through `Photo`.
- **Forms:** editors build forms in CMS → **Forms** (`src/content/forms/*.json`). Each form has a Formspree address, button and thank-you wording, and a `fields` list of Pages CMS **blocks** (`type: block`, `blockKey: type`): heading, text, email, phone, number, date, paragraph, dropdown, services, choice, checkboxes, rating, agree, file. `services` is the **service picker**: a dropdown whose choices `data.ts` fills from the visible services (plus an optional last choice such as Something else), so the form never falls out of step with the Services collection; use it for "What do you need?" rather than a typed dropdown. A page shows a form through a `form` reference field (the `form` component in `.pages.yml`): the Home page banner (quote form card), the Contact page and each service's Quote request section have one. To put a form on another page, add `{ name: form, component: form }` to that page's fields and render `<Form form={copy.form} source="… page" />` inside `{findForm(copy.form)?.formUrl && …}`. `selected` starts a dropdown or single-choice field on the option with that name: each service's page passes its title, which the service picker always offers. A service with no form picked uses the main form (Settings → Business info → Main form, `site.mainForm`); with neither, its quote section shows the contact details only. `src/lib/data.ts` (`forms`) prepares the fields: missing labels get defaults, choice fields with no options are skipped, and each answer is sent under its label (the first email field as `email`, so Formspree's Reply works; a field labeled Subject as `Subject (answer)`, because the hidden `subject` input sets the email's subject line, per Formspree's special fields). Two fields with the same label stop the build with a plain message. `Form.astro` renders them; `site.js` sends with `fetch`, joins ticked checkboxes into one answer, enforces required checkbox groups and the 25 MB / 10 files limits, and swaps in the thank-you message; without JavaScript it still posts normally (multipart when there's a file field). To add a field type: a block in `.pages.yml`, a case in `formField` in `content.config.ts`, and its markup in `Form.astro`. File uploads need a paid Formspree plan. Keep the `_gotcha` spam trap. With `turnstileSiteKey` set in `settings/advanced.json`, the form also renders Cloudflare Turnstile (`.cf-turnstile`, script from challenges.cloudflare.com, allowed in the CSP), which adds a `cf-turnstile-response` token that Formspree verifies with the Secret Key. The Secret Key is configured only in Formspree and must never be committed.
- **Demo switch:** the `DEMO_SITE` build variable (declared in `astro.config.mjs`, read from `astro:env/server`) is only set on the template's demo Worker. It adds `noindex` to every page, blocks crawlers in `robots.txt` and shows the demo banner. Never turn it on for a real organization's site.
- **Structured data:** pages pass schema.org JSON-LD to `Base` via `jsonLd` (Home: the business from `localBusiness()` in `data.ts`, with hours, service areas and Social media as `sameAs`, plus WebSite; each service: Service; blog posts: BlogPosting). Keep it accurate to what's visible on the page. The business's `@type` is `businessType` in `settings/advanced.json` (a schema.org type such as `RoofingContractor`; empty means `LocalBusiness`), never a type written in a template. `checkedFor` in the same file names the site (`worker` in `site.platform.json`) those developer settings were last gone through for; `check-cms` stops the build when it names another site, so a copy of a site can't keep the other's kind of business or time zone unnoticed. Neither file is in the CMS, so an owner's save can't trip it. Don't set `checkedFor` without checking the values (SETUP.md, step 4). Never mark up the business's own rating or reviews (`aggregateRating`, `Review`): Google doesn't accept a business reviewing itself, so the review summary is shown on the page only.
- **Optional dates:** a date an editor may leave empty needs `default: ""` in `.pages.yml`. Without it Pages CMS fills the empty box with today's date when the entry is opened, and the next save keeps it: an offer with no end date would end today. The offer's `ends` and the announcement's `from` and `until` have it. Required dates (a project's, a post's) don't need it.
- **Hours:** Settings → Business hours stores one row per open day (`opens`/`closes` like 7:00 AM). `hours` in `data.ts` joins days with the same hours (Mon–Fri) for display and converts them to 24-hour times for Google. Show hours through `HoursTable.astro`.
- **Announcement bar:** shown above the header while `show` is on and today (in the time zone in `advanced.json`) is between its optional `from` and `until` dates (date pickers; `day()` in `data.ts` treats anything that isn't a date as no date). Dates are checked at build time; if a site relies on them, keep `"rebuild": "daily"` in `site.platform.json` (the nightly rebuild).
- **Social proof:** `reviewSummary` in `data.ts` is the Google rating and review count, read at build time from the Places API (New) when `googlePlaceId` is set in `settings/advanced.json` and the `GOOGLE_PLACES_API_KEY` secret is present (live builds only, see `deploy.yml`; one Enterprise-SKU request per build). Otherwise, or if the request fails, it's the typed Review summary. Its `countText` and `sourceText` are the words beside the number ("212 reviews", "on Google"), from Site wording. Show it with `RatingLine.astro`; never show Google review text without Google's attribution rules. Certifications and brands (`certifications`, `brands`) render through `BadgeTile.astro`: the logo, or the name as a badge.
- **Offers:** `offers` in `data.ts` drops hidden ones and those whose `ends` date is before today, so the nightly rebuild retires them. `ends` is a date picker (`type: date`, saved like 2027-04-30); `date()` in `content.config.ts` reads it and treats anything that isn't a date as no date. `OfferCard.astro` is the one card used everywhere (the `compact` version in the side panel).
- **Groups typed by hand:** a service's optional Group and an area's Region are typed, not picked. `groupNames()` in `data.ts` treats spellings that differ only in capitals or spacing as one group, shown in the spelling used most. `groupServices()` gives services under their groups (in the order of each group's first service, the ones with no group last under Site wording → *Heading for services with no group*); `ServiceCards` uses it with `grouped`, which only the full list has (the Services page and the More sections services block). Home's featured cards, the footer and the lists on area pages stay plain. With no group on any service, nothing changes.
- **Calls to action:** the phone number (`site.phoneLink`) and the quote button (`site.quote`) come from Settings → Business info. `Buttons.astro` with `fallback` shows both when a section's own buttons are empty; use it rather than hard-coding a button.
- **Financing line:** `site.financing` (Settings → Business info → Financing: a line of text and an optional link) shows at the top of each service's page, under the price (`.banner__financing`), and in the contact details beside a form (`QuoteSection`). Empty means neither shows. A page about financing is an Extra page the line links to.
- **Trust badges:** `trustBadges` in `data.ts` is years in business (from In business since), the Licensed and insured switch, the guarantee, then the owner's own list (Settings → Business info → Trust badges → More trust points). `TrustBar.astro` and the footer show them; wording other than Licensed and insured is a trust point, not a new switch.
- **Menu and footer links:** use `menu` and `footerLinks` from `data.ts`, not `site.nav`. A menu item opens the page picked from its list (`page`), or the link typed under it. `linkWorks()` leaves out a link that can't lead anywhere: a list page with nothing on it yet (no projects, offers, areas, services or posts), or a page that was deleted or hidden. Files, addresses in `public/_redirects` and other sites are trusted. The footer lists at most 8 services and 8 areas, then a link to the rest, and shows the logo when there is one.
- **Page titles:** `Base.astro` adds `site.titleName` after each page's title: Settings → Business info → Name in browser tabs and Google, or the business name when that's empty. Structured data always uses the full business name.
- **Menu highlight:** `SiteHeader` highlights the menu item whose link matches the current address, so pages don't pass a label.
- **Branch previews:** `deploy.yml` builds every branch except `main` with `PREVIEW_SITE=true`, which adds `noindex` and a blocking `robots.txt`, like `DEMO_SITE`.
- **Links between pages** end in a trailing slash (`/services/`, `/services/roof-repair/`); the site is configured with `trailingSlash: 'always'`.
- **Changing or removing a URL:** add a 301 to `public/_redirects` so old links keep working. From site-platform 0.5.0 the platform also keeps a record of the live site's addresses: a page that moves (its *Advanced: page address* or file name changed) gets its old address redirected by itself, and an address that disappears is named in the deploy's summary. That is a safety net for changes made in the CMS, not a reason to skip the line in `_redirects`.
- **Accessibility:** use real headings in order (no jumping from h1 to h3; use a `.visually-hidden` h2 if a section needs one), `alt` text on images, labels on controls, and a visible focus. Keep the skip link in `Base.astro` and `prefers-reduced-motion` respected.
- **Comments:** match the existing style: a short header comment per file explaining its role, and brief comments only where the reason isn't obvious.
- **Don't commit generated files:** `dist/`, `.astro/` and `node_modules/` are ignored. Don't hand-edit `package-lock.json`.

## Before you finish

1. `npm run build` passes with no errors.
2. You've looked at every page you touched in the dev server, on desktop and at phone width (375px).
3. Any new or renamed content field is in `.pages.yml`, with a label a volunteer would understand.
4. You've summarised the change in plain language: what changed, which pages to check, and anything the editor now needs to do in the CMS.
