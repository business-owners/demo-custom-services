# Handing a managed site to the client

Most sites stay **fully managed**: BusinessOwners.com builds, hosts and maintains them in its own GitHub organization, with a **dedicated Cloudflare account for each client** ([SETUP.md](SETUP.md)). This checklist is for the sites that move to accounts the client owns. Afterwards, the client can maintain the site with Pages CMS, and with Claude or Codex.

Every site is built the same way, so a handoff never means rebuilding anything:
- **GitHub:** the repository *is* the website (code, content and history), and GitHub's repository transfer moves all of it.
- **Cloudflare:** the client's Cloudflare account already exists, holding only their site. They take over ownership of that account, and the Worker, preview addresses, bot check and analytics stay where they are.

Allow about an hour. The site stays live the whole time.

**When to hand off:**
- **Best: after the client approves the site, a few days before the domain moves.** Launch day then happens once, on the client's accounts.
- **Any time after launch** works too. The domain is already in the same Cloudflare account, so it moves along with the account.

---

## 0. Before you start

- [ ] **Agree in writing** whether BusinessOwners.com stays on as maintainer: a GitHub collaborator and a Cloudflare member, for template updates and support. Without access, you can't merge template updates into their site.
- [ ] The client has a free **GitHub organization** (for example `summitridgeroofing`), so the site doesn't belong to one person's account. At least two people at the business are organization owners.
- [ ] Two people at the client have **Cloudflare logins** to accept the account invitation.
- [ ] The client has a **Formspree** account created with the organization's email address, if the site has forms. On the free plan, file-upload fields don't work.
- [ ] You know who controls the **domain registration** (the registrar login).
- [ ] `main` builds cleanly: `npm run build`.
- [ ] **Ask editors not to save in Pages CMS** until step 4 is done.

## 1. Transfer the GitHub repository

1. Repository → **Settings → General → Danger Zone → Transfer ownership** → the client's organization.
2. The client accepts the transfer. GitHub redirects the old URL, and the history, issues, pull requests and workflow all move with it.
3. **Check the secrets arrived:** repository → **Settings → Secrets and variables → Actions** should list `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Secrets saved on the repository should move with it. Secrets saved on your *organization* never do. If either is missing, re-add it in step 2.
4. The client adds BusinessOwners.com as a collaborator, if you agreed to stay on as maintainer.
5. Update your local clone. The `upstream` remote (the template) stays as it is:
   ```bash
   git remote set-url origin git@github.com:<client>/<repo>.git
   ```
6. **Protect `main`:** **Settings → Rules → Rulesets → New branch ruleset** for `main`, requiring a pull request before merging, so AI-assisted changes arrive as reviewable pull requests. Pages CMS saves commit straight to `main`, so add the Pages CMS app to the ruleset's **bypass list**.

## 2. Hand over the Cloudflare account

The client's dedicated Cloudflare account changes owner. Nothing in it is rebuilt, and the account ID stays the same.

1. **Invite the client:** Cloudflare → that client's account → **Manage Account → Members → Invite** → two client admins, as **Super Administrator**. They accept by email.
2. **Replace the deploy token.** The old token still works, but you created it, so it's replaced as part of the handoff.
   1. The client, or you on a call with them, opens **Manage Account → Account API Tokens → Create Token**, uses the **Edit Cloudflare Workers** template, and limits it to this account. It must be an *account* token, not one under **My Profile**: an account token keeps working when people leave.
   2. Paste it into GitHub → the repository → **Settings → Secrets and variables → Actions** → `CLOUDFLARE_API_TOKEN` → **Update**. `CLOUDFLARE_ACCOUNT_ID` doesn't change.
   3. **Actions → Deploy → Run workflow.** Confirm it finishes and the site still loads.
   4. Back in Cloudflare, **delete the old token**.
3. **Billing:** the site runs on the Free plan, so there's nothing to move. If you added a payment method, the client replaces it with their own, under **Manage Account → Billing**.
4. **Remove yourself last** (**Members** → your login → **Remove**), or downgrade yourself to Administrator if you stay on as maintainer.

**Older sites in a shared account:** if a site was built in BusinessOwners.com's main Cloudflare account instead of a dedicated one, follow [Appendix: a site in a shared Cloudflare account](#appendix-a-site-in-a-shared-cloudflare-account) instead of this step.

## 3. The domain

- **Not launched yet:** do SETUP.md's *Moving the domain (launch day)* now, on the client's account. Leave at least a day between the handoff and the domain switch.
- **Already launched:** the domain's DNS is already in this account, so it moved with step 2, and there's nothing to do.
- **Registration:** if the domain is registered in BusinessOwners.com's name, transfer it to the client's registrar account, or to Cloudflare Registrar on their account. That's separate from DNS and can happen any time. For managed sites, it's best for the client to own the registration from the start.

## 4. Reconnect the services

**Pages CMS**
1. A client admin signs in at **app.pagescms.org** with GitHub and installs the **Pages CMS GitHub App** on the repository, in the client's organization.
2. Re-invite the editors by email from the repository's **Collaborators** screen. Editors don't need GitHub accounts.
3. Make a test edit (for example, a service's short description), save, and confirm it appears on the live site within a couple of minutes.
4. Uninstall the Pages CMS app from BusinessOwners.com's organization for this repository, unless you stay on as maintainer. Then tell editors they can save again.

**Forms (Formspree)**
1. In the client's Formspree account, create one form for each form in Pages CMS → **Forms**.
2. Paste each new endpoint into that form's **Formspree form address**.
3. If the site uses the bot check, paste the Turnstile **Secret Key** into each new Formspree form (Settings → CAPTCHA → Cloudflare Turnstile). The widget is in the client's Cloudflare account, under **Turnstile**, and its Site Key in Site settings stays the same.
4. Send a test from every form and confirm it reaches the client's inbox.
5. Delete the forms from BusinessOwners.com's Formspree account, so no messages for this client arrive there.

**Analytics and custom code:**
- Cloudflare Web Analytics belongs to the account, so it moved in step 2.
- If Settings → Advanced → *Tracking code* holds tracking tags from a BusinessOwners.com account (Google Tag Manager, a pixel), replace them with the client's, or remove them.

## 5. Connect Claude or Codex

Both tools read the instructions in this repository automatically:

- **`AGENTS.md`:** the full project rules. Codex reads it directly.
- **`CLAUDE.md`:** imports `AGENTS.md` for Claude Code, so both tools follow the same rules. Keep the rules in `AGENTS.md`.

Setup for the client:

- **Claude:** Claude Code in the Claude desktop app, or at claude.ai/code. Connect GitHub and grant access to this repository.
- **Codex:** chatgpt.com/codex. Connect GitHub and grant access to this repository.

Grant access to **this repository only**, not every repository in the organization.

How the client should work with either tool:

1. Describe the change in plain words: "Add a financing section to the roof replacement page."
2. The assistant works on a branch and opens a **pull request**.
3. Open the **preview link** posted on the pull request, and check the change on a computer and a phone.
4. Happy → **Merge**. The live site updates in about 2 minutes. Not happy → ask for changes, or close the pull request; nothing went live.

Everyday content (services, projects, reviews, hours, announcements, page wording, photos) is quicker and safer in **Pages CMS**. Use an AI assistant for changes to layout, design, new sections, new pages or new kinds of content.

## 6. Hand over

- [ ] The Deploy workflow ran successfully with the client's new token, and the old token is deleted.
- [ ] Every form sends to the client's Formspree account.
- [ ] Show the client the **editor guide** in `README.md`, section 3, and the preview workflow (*Preview a big change before it goes live*).
- [ ] Write down, and give to the client, who owns: the GitHub organization, the Cloudflare account, the domain registrar, Formspree and the Pages CMS install.
- [ ] Revoke anything of yours they don't need: your Cloudflare membership, your GitHub access, deploy keys, your Pages CMS install.
- [ ] Note any template updates the client should expect, and how they'll receive them (you as collaborator, or not at all).

## Costs

GitHub (private repository), Cloudflare Workers (static site) and Pages CMS (hosted app) are free at this site's size. The client pays for:
- the domain
- Formspree, if they need more than 50 messages a month or file uploads
- their own Claude or ChatGPT plan, if they use an AI assistant

---

## Appendix: a site in a shared Cloudflare account

Older sites, or sites set up before the one-account-per-client rule, may live in a Cloudflare account that also runs other sites. A Worker can't be moved between Cloudflare accounts. But this site keeps no secrets, database or settings outside the repository, so it's quick to recreate in the client's account. Replace step 2 with:

1. The client creates a Cloudflare account and invites you as **Administrator**, so no passwords are shared.
2. Optional: rename the Worker in `wrangler.jsonc` → `"name"` (and `package.json`), in the same commit as step 3. If you rename it any earlier, the next deploy creates a stray Worker in the old account.
3. Create an account token in the client's account (SETUP.md step 5) and replace **both** secrets: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
4. **Actions → Deploy → Run workflow.** Check the new `*.workers.dev` address: the home page, a service page, an area page, the 404 page, and a redirect from `public/_redirects`.
5. Recreate what lived in the old account: the **Turnstile** widget (new Site Key in `src/content/settings/advanced.json`, new Secret Key in each Formspree form), **Web Analytics** (new token in Site settings), and the optional **Preview** custom domain.
6. Move the domain to the client's account: SETUP.md's *Moving the domain*. Recreate the email records (MX, SPF, DKIM, DMARC) before you switch the nameservers.
7. Remove the old Worker and the domain from the shared account.
