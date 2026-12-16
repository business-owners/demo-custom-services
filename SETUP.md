# Setting the theme up for a new business

A checklist for turning this template into a live site for a client. Allow about 2–4 hours, mostly spent on content.

Every site is built the same way: in BusinessOwners.com's GitHub organization, with a **dedicated Cloudflare account for that client** that your login manages. Most clients stay **fully managed** like this. For a client who wants to own the site, build it the same way, then move it to their accounts after they approve it, with [HANDOFF.md](HANDOFF.md). Nothing gets rebuilt.

Keep every client **isolated**: their own repository, and their own Cloudflare account, even when you own both.
- **Why it matters:** a deploy token (and Cloudflare's own Git builds) can deploy to *every* Worker in its Cloudflare account. With several clients in one account, anyone who can commit to one client's repository, including their AI assistant, could replace another client's site. That's not hypothetical: it happened when the demo's updates also deployed to another site in the same account.
- **Other benefits:** separate accounts also keep each client's domain, free-tier limits and billing apart, and make a later handoff simple (see [HANDOFF.md](HANDOFF.md)).

---

## 1. Create the repository

Client sites keep the template's Git history, so later template fixes and features can be merged into every client with one command ([Theme updates later](#theme-updates-later)). So **don't** use GitHub's *Use this template* button: it creates a copy with no shared history, which can't be updated that way.

1. On GitHub, create an **empty** repository (no README, no license):
   - **Owner:** the `business-owners` organization. If the client will own the site later, it's transferred to their organization at handoff.
   - **Name:** for example `northside-hvac-website`.
   - **Visibility: Private.**
2. Copy the template into it, keeping the history, with the template as a second remote named `upstream`:
   ```bash
   git clone git@github.com:business-owners/services-01.git northside-hvac-website
   cd northside-hvac-website
   git remote rename origin upstream
   git remote add origin git@github.com:business-owners/northside-hvac-website.git
   git push -u origin main
   ```
3. Run `npm install`, then `npm run dev`.

The template's history contains only sample content and code (never another client's content), so it's safe to share. The deploy workflow (`.github/workflows/deploy.yml`) comes with it.

## 2. Rename the project

- `site.platform.json` → `"worker"`: the Cloudflare Worker name, for example `northside-hvac`. Then run `npm run sync`, which writes it into `wrangler.jsonc` (a managed file: never edit it by hand). The next `npm run build` stops and asks you to go through the developer settings for this business (step 4): that is expected.
- `package.json` → `"name"` and `"description"`.
- `README.md` → the title and first paragraph.
- `AGENTS.md` → the "What this is" paragraph: the business's name, trade and service area.

## 3. Brand it

- **Colors:** CMS → **Settings → Look, menu & footer → Brand colors** (or `colors` in `src/content/settings/look.json`). Three color codes:
  - **Main dark color:** header, footer and dark sections, such as navy, charcoal or forest green.
  - **Accent color:** buttons, highlights and small labels, usually the brand's brightest color.
  - **Light background color:** the page background; off-white works best.
  - The site makes every other shade from these, and adjusts text colors so they pass WCAG AA contrast. A bright accent such as gold gets dark button text instead of white. If a color had to be changed to stay readable, the build log says so.
- **Fonts:** change the `name` of the two Google fonts under `fonts` in `astro.config.mjs` (headings: `--font-display`, body text: `--font-body`). They're downloaded at build time and served from the site itself.
- **Logo:** CMS → Settings → Look, menu & footer (or `src/content/settings/look.json`). A PNG with a transparent background, at least 200px tall. It's also used as the favicon, the default social image and the logo Google shows.
  - Without a logo, the header shows the short name as a wordmark.
- **Logo on dark:** the header and footer are dark, so ask for a light or white version of the logo.

## 4. Replace the sample content

Everything under `src/content/` is fictional sample data. Replace it with the client's real content, through the CMS or by editing the JSON files:

- [ ] **Settings → Business info:** name, short name, phone, email, address (street only if customers visit), where you work, quote button, trust badges (year founded, licensed and insured, license number, warranty, certification logos), review summary (rating and count from Google), 24/7 badge, financing line, social media.
- [ ] **Settings → Business hours** and **Settings → Announcement bar** (off unless there's a promotion).
- [ ] **Settings → Look, menu & footer:** logo, colors, menu, footer text and extra footer links.
- [ ] **Live address** in `site.platform.json` (`url`). **Developer settings** in `src/content/settings/advanced.json` (not in the CMS, so clients can't change them by accident, and nobody sees them again after setup). The sample's values are for a roofer in the Central time zone, so go through each one:
  - `businessType`: the kind of business Google is told, as a schema.org type from https://schema.org/LocalBusiness. For home services: `RoofingContractor`, `HVACBusiness`, `Plumber`, `Electrician`, `GeneralContractor`, `HousePainter`, `Locksmith`, `MovingCompany`. A trade with no type of its own (lawn care, cleaning, pest control) uses `HomeAndConstructionBusiness`, or leave it empty for plain `LocalBusiness`. Pick the most exact one that fits; a wrong one tells Google the business is something it isn't.
  - `calendarTimezone`: the business's time zone, like `America/New_York`. It decides which day it is for the announcement's dates and for offers ending.
  - `country` and `currency` (outside the US), `turnstileSiteKey`, `analyticsToken`, and `layoutMode` (leave it `locked`; see below).
  - `checkedFor`: when the values above are right for this business, set it to the site's Worker name (`worker` in `site.platform.json`). `npm run build` stops until it matches, so a new site can't go live with the sample's settings.
- [ ] **Services:** one entry per service, with a short description, optional price, photos, What's included, questions and a quote form. Mark 3–4 as *Featured on Home* (2 or 4 look best).
- [ ] **Service areas:** one entry per town or neighborhood, with a *Region* (county or side of town) to group them. Each gets its own page, which helps local search.
- [ ] **Offers:** 2–4 current specials (Offers in the CMS menu), with end dates where they apply. Mark up to 3 as *Featured on Home*, and link each to its services. Ended offers disappear by themselves.
- [ ] **Social proof:** Settings → Business info → *Trust badges*: certifications and awards (with their logos, if the client is allowed to use them), and the brands they install. Type the Google rating and count in *Review summary* as a backup.
- [ ] **Live Google rating** (optional): put the client's Google **Place ID** in `googlePlaceId` in `src/content/settings/advanced.json` (find it with Google's Place ID Finder), and add the `GOOGLE_PLACES_API_KEY` secret to the repository (a key restricted to the Places API (New), from BusinessOwners.com's Google Cloud project). Live builds then read the rating and review count from Google, and the nightly rebuild keeps them current. Each build is one Place Details (Enterprise) request; the free tier is 1,000 a month per Google Cloud account, about 25 sites' worth, then $20 per 1,000.
- [ ] **Projects:** at least 6 with good photos (the Home page shows the latest 6). Link each to its service and area.
- [ ] **Reviews:** real reviews only, with the customer's permission. Mark 3 as *Featured on Home*, and link each to its service.
- [ ] **Team**, **Pages** (the wording of each page section), **Extra pages** (like Financing or Warranty) and the **Privacy** page (update the "Last updated" date).
- [ ] **Blog:** delete the three sample posts in `src/content/posts/`. With no posts, links to the blog leave the menu and the footer by themselves, and come back with the first post. The empty blog page just says there are no posts yet.
- [ ] **Forms:** a Formspree form for the quote form and the Contact form (they can share one), pasted into each form's *Formspree form address*. File uploads need a paid Formspree plan.
- [ ] **Links:** a button or link with an empty URL (or `#`) is hidden automatically. Fill in real URLs, or leave them empty.
- [ ] **Photos and videos:**
  - Replace the template's sample photos (free-license Unsplash photos, fine for the demo only) with the client's own (`src/assets/images/`). The build reports any page that still points at a deleted file.
  - Upload only photos the client owns or has a license for. Real job photos sell far better than stock.
  - Missing photos show a plain branded background on the live site; `npm run dev` labels each spot with the photo that belongs there.
  - The build rejects any file over Cloudflare's 25 MB limit.
- [ ] **Unused sections:** a list page with nothing on it (Projects, Offers, Service areas, Blog) leaves the menu and the footer by itself, so emptying it is enough. For a fixed page the client doesn't need (like About), remove it from the menu and the footer in Settings → Look, menu & footer. Then delete the page file in `src/pages/` and its entry in `.pages.yml`.
- [ ] **Old website:** list every URL from its sitemap (WordPress: `/wp-sitemap.xml`, others: `/sitemap.xml`), and add a 301 redirect for each one to `public/_redirects`. Include contact, test and archive pages.
- [ ] **Placeholder check:** search `src/content/` for `example`, `Summit Ridge`, `Hometown`, `00000`, `555` and `#`, and check that no sample photos remain.

### Locked layout

Every client site starts **locked**: in Pages CMS the client edits the words, photos and *Show this section* switches of each page, but can't add, remove or reorder sections. That keeps the design intact and support simple. Layout changes are a request: make them on a branch (edit `layout` or `extraSections` in the page's JSON file, or open the site temporarily) and send the client the preview.

To give a client full control (only on request):
```bash
node tools/layout-mode.mjs open
```
Commit `.pages.yml` and `src/content/settings/advanced.json` together. `node tools/layout-mode.mjs locked` reverses it; nothing in the content changes either way. After merging a template update, run it again with the site's mode: `npm run build` fails until the two files agree.

Run `npm run build` and fix anything it reports. Review every page on desktop and on a phone, including **hero videos on a real iPhone**.

## 5. Cloudflare

1. Create a **new Cloudflare account** for this client, managed from your login. Cloudflare dashboard → account menu → **Add account**. Name it after the client. If they take the site over later, they take over this account ([HANDOFF.md](HANDOFF.md), step 2).
   - Never put a client site in an account that also runs other projects: its Git builds get deploy access to the whole account.
GitHub builds and deploys the site (`.github/workflows/deploy.yml`), so Cloudflare never needs access to GitHub. You don't create the Worker in the dashboard: the first deploy creates it, named after `"name"` in `wrangler.jsonc`.

2. Open **Workers & Pages** in the new account once, so it gets its `workers.dev` subdomain.
3. **Create a deploy token:** **Manage Account → Account API Tokens → Create Token** → the **Edit Cloudflare Workers** template → limit it to this account → create, and copy the token.
   - An account token belongs to the account, not to you, so it keeps working if you're removed later. If that menu isn't available, use **My Profile → API Tokens** instead, and replace the token when you leave.
4. Copy the **account ID**: it's the long code right after `dash.cloudflare.com/` in the browser's address bar.
5. In the GitHub repository: **Settings → Secrets and variables → Actions → New repository secret**:
   - `CLOUDFLARE_API_TOKEN`: the token
   - `CLOUDFLARE_ACCOUNT_ID`: the account ID
   - Don't add a `DEMO_SITE` variable. It's only for the template's own demo site and would hide the client's site from Google.
6. **Actions → Deploy → Run workflow** (or push to `main`). In about 2 minutes the Worker appears in Cloudflare. Check its `*.workers.dev` address.
7. **Preview links:** every branch other than `main` gets its own Worker Preview automatically (`<branch>-<worker>.<subdomain>.workers.dev`), updated on every push, including Pages CMS saves on that branch, and deleted (best effort; Cloudflare's Previews are in beta) when the branch is deleted. It's posted as a comment on the branch's pull request. Editors use this for big content changes (README.md, *Preview a big change before it goes live*).
   - **Optional, nicer address:** Worker → **Domains → Add Domain**, enter a dedicated name such as `preview.theirdomain.org`, and enable it for **Preview** traffic only. Branch previews then also appear at `<branch>.preview.theirdomain.org`. The bare `preview.theirdomain.org` shows nothing by itself. Cloudflare doesn't add `noindex` to custom-domain previews, but each page's canonical link still points search engines at the live site.
8. **Build failure alerts:** GitHub emails whoever triggered a failed run. Make sure that's you: **GitHub → Settings → Notifications → Actions** → failed workflows only. A failed build leaves the previous version live.

**Alternative:** Cloudflare can build the site itself instead (**Workers & Pages → Create → Connect GitHub**; build command `npm run build`, deploy command `npx wrangler deploy`). Then leave the two secrets out, so the workflow only checks the build and doesn't deploy a second time.

### Moving the domain (launch day)

Do this only when the content is final.

1. **Record what exists:** before touching anything, write down the domain's current DNS records at the registrar. In particular:
   - **email:** MX records, and SPF, DKIM and DMARC TXT records
   - any `google-site-verification` or other verification TXT records
   - subdomains in use
2. **Add the domain** to the client's Cloudflare account (**Add a domain**, Free plan). Compare the records Cloudflare imports with your list, and add anything missing.
3. **Email check:** if the domain uses Google Workspace or Microsoft 365, confirm the MX records and SPF TXT are present.
   - If DKIM and DMARC are missing, this is a good time to add them: turn on DKIM in the email admin console, then add a TXT record at `_dmarc` with `v=DMARC1; p=none; rua=mailto:<their email>`.
4. **AI crawlers:** domain → **AI Crawl Control**. Make sure search crawlers (Googlebot, Bingbot, OAI-SearchBot, PerplexityBot) are allowed. Blocking AI *training* crawlers is optional; decide it with the client.
5. **Switch the nameservers** at the registrar to the two Cloudflare gives you. Wait for the domain to show **Active**.
6. **Attach the domain:** Worker → **Settings → Domains & Routes → Add → Custom domain** → the main address (for example `example.org`).
   - Add the other form (`www.example.org`) too. Then redirect it with **Rules → Redirect Rules**: `www` → the main address, 301, keeping the path.
7. **HTTPS:** domain → **SSL/TLS → Edge Certificates** → turn on **Always Use HTTPS**.
8. Make sure `url` in `src/content/settings/advanced.json` matches the main address exactly, with no trailing slash. Canonical URLs, `robots.txt` and the sitemap all use it.
9. **Test:**
   - `http://`, `https://`, `www` and non-`www` all end up at the main address.
   - Three old URLs redirect.
   - A made-up URL shows the 404 page.
   - Send and receive a test email.
10. **Clean up:** delete any old Workers or test deployments that still serve the site at another address.

### After launch

- [ ] **Google Search Console:** add or verify the domain (keep any existing verification TXT record), then submit `https://<domain>/sitemap-index.xml`.
- [ ] **Bing Webmaster Tools:** import the site from Search Console.
- [ ] **Analytics (optional):** Cloudflare → **Analytics & Logs → Web Analytics** → add the site → copy the token into `analyticsToken` in `src/content/settings/advanced.json`. It's free, uses no cookies, and needs no consent banner.
- [ ] **Forms:** create an account at formspree.io *with the organization's email address* (messages go there), add a form, and paste its endpoint (Integration → Form endpoint, like `https://formspree.io/f/abcd1234`) into **Forms → Contact → Formspree form address**. Do the same for every other form in **Forms** (each can have its own Formspree form, or share one), and delete the sample forms the organization doesn't need. The template's sample addresses send to the template owner, so always replace them. File upload fields need a paid Formspree plan; on the free plan, sending a form that has one fails. Then send a test message from the live Contact page, and confirm it arrives (Formspree asks you to confirm the first one).
- [ ] **Bot check for the form (recommended):** in the organization's Cloudflare → **Turnstile → Add widget**, add the site's domain(s), including the `*.workers.dev` address if you test there. Paste the **Site Key** into `turnstileSiteKey` in `src/content/settings/advanced.json` (it covers every form). The template's sample key only works on the template owner's domains, so always replace it, or clear it. **After** the site has rebuilt and the check shows up, paste the **Secret Key** in Formspree → each form → Settings → CAPTCHA → Adjust settings → Cloudflare Turnstile. In the other order, Formspree rejects every message until the site catches up. Send a test message afterwards.
- [ ] **Tag manager or other tracking (optional):** paste the service's snippets into Settings → Advanced → *Tracking code* (head and body) (Google Tag Manager gives you one for each). Any custom code turns off the site's Content-Security-Policy so the tags can load, and tracking that sets cookies may need a mention on the Privacy page.
- [ ] **Google Business Profile:** create or claim it with the same name, email and city as the site.

## 6. Pages CMS

1. Sign in at **app.pagescms.org** with GitHub, and install the **Pages CMS GitHub App** for this repository only.
2. Invite the client's editors by email (**Collaborators**). They don't need GitHub accounts.
3. Make a test edit and confirm it goes live.

## 7. Give the client's AI assistant access (optional)

1. Invite the client's people to the repository on GitHub (**Settings → Collaborators**, or as outside collaborators in your organization).
2. They connect Claude Code (claude.ai/code or the desktop app) or Codex (chatgpt.com/codex) to their GitHub account, and select this repository.
3. The assistant follows `AGENTS.md`: it works on a branch, opens a pull request (which gets a preview link), and keeps the CMS in sync.
4. Agree in writing who merges pull requests and whether fixing assistant-made problems is billable.

## 8. Hand over

- [ ] Walk the client through the **Editor guide** in `README.md` (section 3).
- [ ] Write down who owns what: domain, repository, Cloudflare account, Pages CMS, and the contacts for each.
- [ ] Note any custom changes you made to the theme for this client, so later theme updates can be applied carefully.

## Theme updates later

Client repositories share the template's history (step 1), with the template as the `upstream` remote. To bring the latest template into a client's site:

```bash
git switch -c template-update
git fetch upstream
git merge upstream/main
```

Then:
1. **Conflicts** are almost always in `src/content/`, which belongs to the client: keep the client's version (`git checkout --ours src/content/<file>`). Code conflicts mean the client's code was changed; keep those changes to a minimum so updates stay easy.
2. Run `node tools/migrate-content.mjs` (safe to run more than once). It makes the one-time content changes a template update needs and says what it changed. Today that is one thing: page addresses now come from each entry's file name rather than its title, so it writes the address a page has today into its *Advanced: page address* box wherever the two differ (every blog post, and any service, area or offer that was renamed after it was added). Nothing moves.
   - Also check the Google description of each fixed page (Home, About, Services…): it is now required, 70 to 160 characters. `npm run build` names any that is empty.
   - If `npm run build` says the developer settings haven't been checked for this site: go through `businessType`, `calendarTimezone`, `country` and `currency` in `src/content/settings/advanced.json` as in step 4, then set `checkedFor` to the site's Worker name. It asks once.
3. `npm run build`, push the branch, check its preview, and merge the pull request.

**A client created with GitHub's *Use this template* button** (no shared history) can be connected once: add the remote, then `git merge upstream/main --allow-unrelated-histories` and resolve every conflict by keeping the client's content and the template's code. After that, normal updates work. For a test site, it's usually simpler to recreate it from step 1.

---

## The template's demo site

The template repository itself deploys to a demo site, so prospects can click through the theme and every template change gets built and checked on Cloudflare.

- **Where:** a Cloudflare account used only for the template business (never a client's account). Deploy it the same way as a client site (step 5), with that account's token and ID in the template repository's secrets. Each template's `wrangler.jsonc` needs a unique `"name"`, since all the demos share the account.
- **Demo switch:** in the template repository, **Settings → Secrets and variables → Actions → Variables**, add `DEMO_SITE` = `true`. Every page then tells search engines not to index it, `robots.txt` blocks all crawlers, and a "Demo site" banner appears at the top. Repositories created from the template don't copy variables or secrets, so client sites never inherit it.
- **Build failure alerts:** turn them on (as in step 5). A failed demo build means the template itself is broken.
- **Pages CMS:** connect it to the template repository to fill in the demo. Sign in at app.pagescms.org, install the Pages CMS GitHub App on the template org (all repositories), and open the template. Each save is a commit to the template's `main`, so the demo rebuilds in 1–2 minutes.
  - **Sample content is the template's content.** Every new client site starts with it, so keep it fictional: no real business, customer or employee names.
  - **Media must be licensed for reuse on client sites** (for example Unsplash or Pexels). Never use photos from a client's site.
