// DATA LAYER — prepares CMS content for the templates.
// Sorting, filtering, relationships (service ↔ projects, reviews, areas) and derived values
// (hours, trust badges, the announcement's dates, section order) all live here.
import fs from 'node:fs';
import path from 'node:path';
import { getCollection, type CollectionEntry } from 'astro:content';
import { site as businessJson, look as lookJson, tracking as trackingJson, hours as hoursJson, announcement as announcementJson, wording, fillBusiness, fillSectionsField, type SectionsField } from '../content/cms';
// Developer settings (not in the CMS): live address, time zone, country, currency, bot check key, analytics, layout mode,
// and the kind of business for Google (a schema.org type such as RoofingContractor or Plumber; empty means LocalBusiness)
import advancedJson from '../content/settings/advanced.json';
import { GOOGLE_PLACES_API_KEY } from 'astro:env/server';
const advanced: { url: string; calendarTimezone: string; country: string; currency: string; turnstileSiteKey: string; analyticsToken: string; layoutMode: string; googlePlaceId: string; businessType: string } =
  Object.assign({ url: '', calendarTimezone: 'America/Chicago', country: 'US', currency: 'USD', turnstileSiteKey: '', analyticsToken: '', layoutMode: 'locked', googlePlaceId: '', businessType: '' }, advancedJson);

// '' or '#' means "no link yet": templates hide that button or link instead of pointing nowhere.
export const realLink = (url?: string | null) => { const u = String(url ?? '').trim(); return u === '#' ? '' : u; };
// URL slug: 'Roof Repair' → 'roof-repair'
export const slugify = (text: string) => String(text).toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export const isExternal = (url: string) => /^https?:/i.test(url || '');
// Paragraphs from a CMS text box: a blank line starts a new one
export const paras = (text: string) => String(text ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
// Wording from the CMS with {tokens} in it: fillText('Projects in {area}', { area: 'Lakeside' })
export const fillText = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((t, [key, value]) => t.replaceAll(`{${key}}`, String(value)), String(text ?? '')).trim();
const byOrder = (a: { order: number }, b: { order: number }) => (a.order || 0) - (b.order || 0);
// Two entries can't share an address: the second would silently replace the first, so the build stops and says which
const uniqueAddresses = (where: string, items: { title: string; url: string }[]) => {
  const seen = new Map<string, string>();
  for (const x of items) {
    const first = seen.get(x.url);
    if (first !== undefined) throw new Error(`${where}: "${first}" and "${x.title}" would both be at ${x.url}. Give one of them a different address under Advanced: page address.`);
    seen.set(x.url, x.title);
  }
};
// An entry's file name without its ending: 'roof-repair' for src/content/services/roof-repair.json. Pages CMS names the
// file when the entry is created and keeps it when the title changes, so the page's address and the links other
// entries hold to it (saved as file paths) are both built from it: retitling a service doesn't move its page.
const fileName = (entry: { id: string; filePath?: string }) => (entry.filePath ? path.basename(entry.filePath).replace(/\.[^.]+$/, '') : entry.id);
// A collection's entries, with {name}, {phone}, {city} and {email} in their text filled from Business info (cms.ts).
// A blog post's article text is the one place they aren't: it's Markdown, rendered straight from the file.
type CollectionName = Parameters<typeof getCollection>[0];
const load = async <C extends CollectionName>(name: C) => (await getCollection(name)).map((entry) => ({ ...entry, data: fillBusiness(entry.data) }));
// A reference saved by the CMS may be a path ("src/content/services/gutters.json") or an id ("gutters")
const refId = (ref: string) => (ref || '').split('/').pop()!.replace(/\.json$/, '');

// Today in the business's time zone, like '2026-11-05' (for the announcement bar's dates)
const tz = advanced.calendarTimezone || 'America/Chicago';
export const today = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

// ---------- Business info, look and tracking, read as one `site` ----------
const phone = businessJson.phone.trim();
const since = Number(businessJson.trust.since) || 0;
const years = since ? new Date().getFullYear() - since : 0;
export const site = {
  ...businessJson,
  ...lookJson,
  ...trackingJson,
  ...advanced,
  // The live address comes from site.platform.json (the platform sets it as Astro's `site`)
  url: import.meta.env.SITE,
  phone,
  // For tel: links: digits and a leading +, so phones dial it correctly
  phoneLink: phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : '',
  quote: { label: businessJson.quoteButton.label.trim() || 'Contact us', url: realLink(businessJson.quoteButton.url) || '/contact/' },
  locality: [businessJson.city.trim(), businessJson.state.trim()].filter(Boolean).join(', '),
  // After each page's title in the browser tab and in Google: the business name, or a shorter one when it's long
  titleName: businessJson.titleName.trim() || businessJson.fullName,
  socialLinks: businessJson.socialLinks.filter((s) => realLink(s.url)),
  copyright: lookJson.copyright.trim() || `© ${new Date().getFullYear()} ${businessJson.fullName}`,
  emergency: businessJson.emergency.show && businessJson.emergency.label.trim() ? businessJson.emergency.label.trim() : '',
  financing: { text: businessJson.financing.text.trim(), url: realLink(businessJson.financing.url) },
  country: advanced.country.trim().toUpperCase() || 'US',
  currency: advanced.currency.trim().toUpperCase() || 'USD',
};

// Trust badges: the short facts under the Home banner and in the footer. Empty ones are left out.
// Years in business, the Licensed and insured switch and the guarantee come first, then the owner's own list.
export const trustBadges = [
  years > 0 ? { icon: 'calendar', label: fillText(wording.trust.years, { years }), detail: fillText(wording.trust.since, { year: since }) } : null,
  businessJson.trust.licensed ? { icon: 'shield', label: wording.trust.licensed, detail: businessJson.trust.license.trim() } : null,
  businessJson.trust.warranty.trim() ? { icon: 'check', label: businessJson.trust.warranty.trim(), detail: '' } : null,
  ...businessJson.trust.points.map((p) => ({ icon: 'shield', label: p.label.trim(), detail: p.detail.trim() })),
].filter((b): b is { icon: string; label: string; detail: string } => b !== null && b.label !== '');
const tile = (x: { name: string; logo: string; url?: string; detail?: string }) => ({ name: x.name.trim(), logo: x.logo, url: realLink(x.url), detail: (x.detail ?? '').trim() });
export const certifications = businessJson.trust.certifications.filter((c) => c.name.trim()).map(tile);
export const brands = businessJson.trust.brands.filter((b) => b.name.trim()).map(tile);

// Review summary: the Google rating when the build can read it (googlePlaceId in advanced.json plus the
// GOOGLE_PLACES_API_KEY secret), otherwise what's typed in Settings → Business info → Review summary.
// One Place Details request per build (the Enterprise SKU: 1,000 free a month per Google Cloud account).
const googleRating = async () => {
  const id = advanced.googlePlaceId.trim();
  if (!id || !GOOGLE_PLACES_API_KEY) return null;
  try {
    const res = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}`, {
      headers: { 'X-Goog-Api-Key': GOOGLE_PLACES_API_KEY, 'X-Goog-FieldMask': 'rating,userRatingCount,googleMapsUri' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const place = (await res.json()) as { rating?: number; userRatingCount?: number; googleMapsUri?: string };
    if (!place.rating) throw new Error('no rating yet');
    return { rating: place.rating, count: place.userRatingCount ?? 0, source: 'Google', url: place.googleMapsUri ?? '' };
  } catch (error) {
    console.warn(`[reviews] Couldn't read the Google rating (${(error as Error).message}); using Settings → Business info → Review summary.`);
    return null;
  }
};
const typed = { rating: parseFloat(businessJson.reviews.rating), count: Number(businessJson.reviews.count) || 0, source: businessJson.reviews.source.trim(), url: realLink(businessJson.reviews.url) };
const rated = (await googleRating()) ?? typed;
// countText and sourceText are the words beside the rating ("212 reviews", "on Google"), from Site wording; empty when there's no count or source
export const reviewSummary = rated.rating > 0
  ? { ...rated, rating: rated.rating.toFixed(1), url: rated.url || typed.url,
      countText: rated.count > 0 ? fillText(wording.reviews.count, { count: rated.count.toLocaleString('en-US') }) : '',
      sourceText: rated.source ? fillText(wording.reviews.source, { source: rated.source }) : '' }
  : null;

// ---------- Business hours: consecutive days with the same hours are joined ("Mon–Fri") ----------
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const tidyTime = (t: string) => t.trim().toUpperCase().replace(/\s*([AP]M)$/, ' $1').replace(/^(\d{1,2}) /, '$1:00 ');
// '7:00 AM' → '07:00' for Google
const to24 = (t: string) => {
  const m = tidyTime(t).match(/^(\d{1,2}):(\d{2}) ([AP])M$/);
  if (!m) return '';
  const h = (Number(m[1]) % 12) + (m[3] === 'P' ? 12 : 0);
  return `${String(h).padStart(2, '0')}:${m[2]}`;
};
const openDays = DAYS.map((day) => hoursJson.days.find((d) => d.day === day)).map((d, i) => (d ? { day: DAYS[i], opens: tidyTime(d.opens), closes: tidyTime(d.closes) } : null));
const dayText = openDays.map((d) => (d ? `${d.opens} – ${d.closes}` : wording.trust.closed));
const hourRows: { days: string; hours: string }[] = [];
for (let i = 0; i < DAYS.length;) {
  let j = i;
  while (j + 1 < DAYS.length && dayText[j + 1] === dayText[i]) j++;
  hourRows.push({ days: i === j ? DAYS[i].slice(0, 3) : `${DAYS[i].slice(0, 3)}–${DAYS[j].slice(0, 3)}`, hours: dayText[i] });
  i = j + 1;
}
export const hours = {
  rows: hoursJson.days.length ? hourRows : [],
  byAppointment: hoursJson.byAppointment,
  note: hoursJson.note.trim(),
  // schema.org openingHoursSpecification for the LocalBusiness record
  schema: openDays.filter((d): d is NonNullable<typeof d> => d !== null).map((d) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: d.day, opens: to24(d.opens), closes: to24(d.closes) })),
};

// ---------- Announcement bar: shown between its dates ----------
// A date from the CMS's date picker, as 2027-04-30. Empty, or anything that isn't a date, is '' (no date).
const day = (value: unknown) => (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value.trim()) ? value.trim().slice(0, 10) : '');
const a = { ...announcementJson, from: day(announcementJson.from), until: day(announcementJson.until) };
export const announcement = a.show && a.text.trim() && (!a.from || a.from <= today) && (!a.until || a.until >= today)
  ? { text: a.text.trim(), linkLabel: a.linkLabel.trim(), linkUrl: realLink(a.linkUrl) }
  : null;

// ---------- Section order (locked layout) ----------
// Each page has its fixed sections in a default order. On an open site the Advanced: section order list can
// change it; sections it leaves out keep their default place at the end. Sections switched off are skipped.
export const sectionOrder = <K extends string>(defaults: readonly K[], layout: string[] = []) => {
  const chosen = layout.filter((k): k is K => (defaults as readonly string[]).includes(k));
  return [...new Set([...chosen, ...defaults])];
};
// More sections (open sites only): blanks filled, hidden ones left out
export const extraSections = (value: unknown): SectionsField => fillSectionsField(value).filter((s) => !s.hidden);

// ---------- Group names typed by hand (a service's Group, an area's Region) ----------
// Capital letters and extra spaces don't make a new group: "North County" and "north  county" are one, shown in
// the spelling used most (a tie goes to whichever entry comes first).
const groupKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();
const groupNames = (names: string[]) => {
  const counts = new Map<string, Map<string, number>>();
  for (const name of names.map((n) => n.trim().replace(/\s+/g, ' ')).filter(Boolean)) {
    const spellings = counts.get(groupKey(name)) ?? counts.set(groupKey(name), new Map()).get(groupKey(name))!;
    spellings.set(name, (spellings.get(name) ?? 0) + 1);
  }
  const chosen = new Map([...counts].map(([key, spellings]) => [key, [...spellings].sort((x, y) => y[1] - x[1])[0][0]]));
  return (name: string) => chosen.get(groupKey(name)) ?? '';
};

// ---------- Services ----------
const rawServices = (await load('services')).filter((s) => !s.data.hidden);
const serviceGroupName = groupNames(rawServices.map((s) => s.data.group));
export const services = rawServices
  .map((entry) => {
    const s = entry.data;
    const slug = s.slug || slugify(fileName(entry));
    return { ...s, id: fileName(entry), slug, url: `/services/${slug}/`, group: serviceGroupName(s.group), cardPhoto: s.cardPhoto || s.bannerPhoto, bannerPhoto: s.bannerPhoto || s.cardPhoto };
  })
  .sort(byOrder);
uniqueAddresses('Your content → Services', services);
export type Service = (typeof services)[number];
const findService = (ref: string) => services.find((s) => s.id === refId(ref)) ?? null;
export const featuredServices = services.some((s) => s.featured) ? services.filter((s) => s.featured) : services;
// Services under their Group headings, for a long list: groups in the order their first service comes, the ones with
// no group last. When no service has a group this is one unnamed group, and the list looks as it always did.
export const groupServices = (items: Service[]) => {
  const names = [...new Set(items.map((s) => s.group))].sort((x, y) => (x === '' ? 1 : 0) - (y === '' ? 1 : 0));
  return names.map((group) => ({ group, services: items.filter((s) => s.group === group) }));
};

// ---------- Service areas, grouped by region (regions in the order they're first used, A–Z within) ----------
const rawAreas = (await load('areas')).filter((a) => !a.data.hidden);
const regionName = groupNames(rawAreas.map((a) => a.data.region));
export const areas = rawAreas
  .map((entry) => {
    const ar = entry.data;
    const slug = ar.slug || slugify(fileName(entry));
    const offered = ar.services.map(findService).filter((s): s is Service => s !== null);
    return { ...ar, id: fileName(entry), slug, url: `/areas/${slug}/`, region: regionName(ar.region), services: offered.length ? offered : services };
  })
  .sort((x, y) => x.title.localeCompare(y.title));
uniqueAddresses('Your content → Service areas', areas);
export type Area = (typeof areas)[number];
const findArea = (ref: string) => areas.find((x) => x.id === refId(ref)) ?? null;
export const areaGroups = (() => {
  const names = [...new Set(areas.map((x) => x.region))].sort((x, y) => (x === '' ? 1 : y === '' ? -1 : x.localeCompare(y)));
  return names.map((region) => ({ region, areas: areas.filter((x) => x.region === region) }));
})();

// ---------- Offers: shown until the day after their end date ----------
export const offers = (await load('offers'))
  .filter((o) => !o.data.hidden && (!o.data.ends || o.data.ends >= today))
  .map((entry) => {
    const o = entry.data;
    const slug = o.slug || slugify(fileName(entry));
    const url = `/offers/${slug}/`;
    return {
      ...o, id: fileName(entry), slug, url,
      buttonLabel: o.buttonLabel.trim() || wording.work.offerButton,
      buttonUrl: realLink(o.buttonUrl) || url,
      endsLabel: o.ends ? fillText(wording.work.offerEnds, { date: new Date(`${o.ends}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) }) : '',
      serviceIds: o.services.map(refId),
    };
  })
  .sort(byOrder);
uniqueAddresses('Your content → Offers', offers);
export type Offer = (typeof offers)[number];
export const featuredOffers = offers.filter((o) => o.featured);
export const offersFor = (service: Service) => offers.filter((o) => o.serviceIds.includes(service.id));

// ---------- Projects (newest first) ----------
const longMonth = (iso: string) => {
  const [y, m] = iso.split('-').map(Number);
  return y && m ? new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
};
export const projects = (await load('projects'))
  .filter((p) => !p.data.hidden)
  .map((entry) => {
    const p = entry.data;
    return { ...p, id: fileName(entry), cover: p.photos[0] ?? '', dateLabel: longMonth(p.date), service: findService(p.service), area: findArea(p.area) };
  })
  .sort((x, y) => y.date.localeCompare(x.date));
export type Project = (typeof projects)[number];
export const projectsFor = (service: Service) => projects.filter((p) => p.service?.id === service.id);

// ---------- Testimonials ----------
export const testimonials = (await load('testimonials'))
  .filter((t) => !t.data.hidden && t.data.quote.trim())
  .map((entry) => {
    const t = entry.data;
    return { ...t, id: fileName(entry), stars: Number(t.rating) || 0, service: findService(t.service), area: findArea(t.area) };
  })
  .sort(byOrder);
export type Testimonial = (typeof testimonials)[number];
export const featuredTestimonials = testimonials.some((t) => t.featured) ? testimonials.filter((t) => t.featured) : testimonials.slice(0, 3);
export const testimonialsFor = (service: Service) => testimonials.filter((t) => t.service?.id === service.id);
// An area's page: the reviews linked to that area first, then the featured ones
export const testimonialsForArea = (area: Area) => {
  const own = testimonials.filter((t) => t.area?.id === area.id);
  return [...own, ...featuredTestimonials.filter((t) => !own.includes(t))];
};

// ---------- Team ----------
export const team = (await load('team')).filter((p) => !p.data.hidden).map((p) => ({ id: fileName(p), ...p.data })).sort(byOrder);

// ---------- Blog posts (newest first; drafts never reach the live site) ----------
const longDate = (date: Date) => date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export const posts = (await load('posts'))
  .filter((p) => !p.data.draft)
  .map((entry) => {
    const p = entry.data;
    // Post files start with the day they were written (2026-03-01-spring-checklist.md), which stays out of the address
    const slug = p.slug || slugify(fileName(entry).replace(/^\d{4}-\d{2}-\d{2}-/, ''));
    const words = (entry.body ?? '').split(/\s+/).filter(Boolean).length;
    return {
      ...p,
      entry,
      slug,
      url: `/blog/${slug}/`,
      author: p.author || site.fullName,
      dateIso: p.date.toISOString().slice(0, 10),
      dateLabel: longDate(p.date),
      readingMinutes: Math.max(1, Math.round(words / 200)),
      description: p.seoDescription || p.summary,
    };
  })
  .sort((x, y) => y.date.getTime() - x.date.getTime());
uniqueAddresses('Your content → Blog posts', posts);
export type Post = (typeof posts)[number];

// ---------- Forms (Formspree): CMS → Forms. Pages pick one with a "Form" field. ----------
// Turns the CMS field list into what Form.astro renders: fills in missing labels, gives every field the
// name Formspree receives (its label, so emails read naturally), and drops fields that can't work.
const FIELD_FALLBACK: Record<string, string> = {
  text: 'Your answer', email: 'Email', phone: 'Phone', number: 'Number', date: 'Date', paragraph: 'Message',
  dropdown: 'Choose one', choice: 'Choose one', checkboxes: 'Choose all that apply', rating: 'Rating', agree: 'I agree', file: 'File',
};
const HALF_OK = ['text', 'email', 'phone', 'number', 'date', 'dropdown', 'file'];
const FILE_TYPES: Record<string, string> = {
  images: 'image/*', pdf: '.pdf', documents: '.pdf,.doc,.docx,.txt,.rtf,.odt', 'images-pdf': 'image/*,.pdf',
};
const formFieldName = (label: string) => label.replace(/[[\]]/g, '').replace(/\s+/g, ' ').trim().replace(/^_+/, '').slice(0, 100);

type RawField = CollectionEntry<'forms'>['data']['fields'][number];
// steps: the numbers of a rating scale; acceptTypes: the browser's file filter for a file upload
export type FormField = RawField & { name: string; half: boolean; steps: string[]; acceptTypes?: string };
const ratingSteps = (from?: number | null, to?: number | null) => {
  let lo = Math.round(from ?? 1), hi = Math.round(to ?? 5);
  if (hi < lo) [lo, hi] = [hi, lo];
  hi = Math.min(hi, lo + 10); // at most 11 choices, like 0–10
  return Array.from({ length: hi - lo + 1 }, (_, i) => String(lo + i));
};

export const forms = (await load('forms')).map((f) => {
  const names = new Set<string>();
  let emailTaken = false;
  const fields = f.data.fields.flatMap((raw): FormField[] => {
    // A service picker is a dropdown whose choices are the services on the site, so the form can't fall out of step
    // with them: a new service appears, a renamed one keeps its pre-selection, a hidden one drops out.
    // With no services yet there is nothing to pick, and the field is left out like any dropdown without options.
    const field = raw.type === 'services'
      ? { ...raw, type: 'dropdown' as const, options: services.length ? [...services.map((s) => s.title.trim()), raw.other.trim()].filter(Boolean) : [] }
      : raw;
    if (field.type === 'heading') return field.label.trim() || field.text.trim() ? [{ ...field, name: '', half: false, steps: [] }] : [];
    if ('options' in field && !field.options.length) return []; // a dropdown or choice with no options yet
    const label = field.label.trim() || FIELD_FALLBACK[field.type];
    // The first Email field is sent as "email", so Formspree's Reply goes to the visitor
    let name = field.type === 'email' && !emailTaken ? 'email' : formFieldName(label);
    // "subject" sets the email's subject line (Form.astro sends it), so a field labeled Subject is sent under another name
    if (name.toLowerCase() === 'subject') name = `${name} (answer)`;
    if (field.type === 'email') emailTaken = true;
    if (names.has(name.toLowerCase())) {
      throw new Error(`Forms → "${f.data.title}": two fields are both labeled "${label}". Give each field its own label, so their answers don't overwrite each other.`);
    }
    names.add(name.toLowerCase());
    return [{
      ...field, label, name,
      half: 'width' in field && field.width === 'half' && HALF_OK.includes(field.type),
      steps: field.type === 'rating' ? ratingSteps(field.from, field.to) : [],
      acceptTypes: field.type === 'file' ? FILE_TYPES[field.accept] || undefined : undefined,
    }];
  });
  return { id: fileName(f), ...f.data, formId: f.data.formId.trim(), fields, hasFiles: fields.some((x) => x.type === 'file') };
});
export type SiteForm = (typeof forms)[number];
// A page's "Form" field holds the form file's path; an empty or missing form means "no form here"
export const findForm = (ref: string) => (ref ? forms.find((f) => f.id === refId(ref)) ?? null : null);

// ---------- Extra pages (CMS → Pages → Extra pages): simple pages at /<slug>/ ----------
// Addresses the site already uses can't be taken by an extra page.
const TAKEN = ['about', 'areas', 'blog', 'contact', 'offers', 'privacy', 'projects', 'services', '404', 'robots-txt', 'sitemap-index'];
export const customPages = (await load('customPages'))
  .filter((p) => !p.data.hidden)
  .map((entry) => {
    const p = entry.data;
    const slug = p.slug || slugify(fileName(entry));
    if (TAKEN.includes(slug)) throw new Error(`Pages → Extra pages → "${p.title}": the address /${slug}/ is already used by the site. Set a different Page address.`);
    return { ...p, id: fileName(entry), slug, url: `/${slug}/`, extraSections: extraSections(p.extraSections) };
  });
uniqueAddresses('Pages → Extra pages', customPages);
export type CustomPage = (typeof customPages)[number];

// ---------- Menu and footer links ----------
// A link is left out when it can't lead anywhere: a list page with nothing on it yet (no projects, no offers),
// or a page that has been deleted or hidden. Files, old addresses in public/_redirects and other sites are trusted.
const LIST_PAGES: Record<string, unknown[]> = { '/services/': services, '/projects/': projects, '/areas/': areas, '/offers/': offers, '/blog/': posts };
const addresses = new Set(['/', '/about/', '/contact/', '/privacy/', ...Object.keys(LIST_PAGES), ...[...services, ...areas, ...offers, ...posts, ...customPages].map((x) => x.url)]);
const redirectsFile = path.join(process.cwd(), 'public/_redirects');
const redirected = (fs.existsSync(redirectsFile) ? fs.readFileSync(redirectsFile, 'utf8') : '').split('\n')
  .map((line) => line.trim()).filter((line) => line.startsWith('/')).map((line) => line.split(/\s+/)[0].replace(/[*:].*$/, ''));
export const linkWorks = (url: string) => {
  if (!url.startsWith('/') || url.startsWith('//')) return Boolean(url);
  const address = url.split(/[?#]/)[0];
  if (/\.[a-z0-9]+$/i.test(address) || redirected.some((from) => address.startsWith(from))) return true;
  const page = address.replace(/\/?$/, '/');
  if (page in LIST_PAGES) return LIST_PAGES[page].length > 0;
  return addresses.has(page) || page.startsWith('/blog/page/');
};
// The main menu: each item opens the page picked from the list, or the link typed under it
const MENU_PAGES: Record<string, string> = { home: '/', services: '/services/', projects: '/projects/', areas: '/areas/', offers: '/offers/', about: '/about/', contact: '/contact/', blog: '/blog/' };
export const menu = lookJson.nav
  .map((item) => ({ label: item.label.trim(), url: MENU_PAGES[item.page] ?? realLink(item.url) }))
  .filter((item) => item.label && linkWorks(item.url));
export const footerLinks = lookJson.footerLinks.map((l) => ({ label: l.label.trim(), url: realLink(l.url) })).filter((l) => l.label && linkWorks(l.url));

// ---------- Structured data: the business's record on Home ----------
// The rating is left out on purpose: Google doesn't accept a business marking up reviews of itself, so the review
// summary is shown on the page (RatingLine) and never in structured data.
export const businessType = advanced.businessType.trim() || 'LocalBusiness';
export const localBusiness = () => ({
  '@context': 'https://schema.org',
  '@type': businessType,
  '@id': new URL('/#business', site.url).href,
  name: site.fullName,
  url: new URL('/', site.url).href,
  telephone: site.phone || undefined,
  email: site.email || undefined,
  description: site.description || undefined,
  address: { '@type': 'PostalAddress', streetAddress: site.street || undefined, addressLocality: site.city, addressRegion: site.state, postalCode: site.zip || undefined, addressCountry: site.country },
  areaServed: areas.map((x) => ({ '@type': 'City', name: x.title })),
  openingHoursSpecification: hours.schema.length ? hours.schema : undefined,
  sameAs: site.socialLinks.map((s) => s.url),
});
