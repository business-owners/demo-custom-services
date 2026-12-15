// CONTENT COLLECTIONS — the shape of every record the CMS edits.
// Pages CMS writes these JSON files (see .pages.yml); Astro validates them here at build time,
// so a malformed entry fails the build with a clear message instead of breaking the live site.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// CMS fields can be missing, empty or null — normalise them to safe defaults.
const text = () => z.string().nullish().transform((v) => v ?? '');
const flag = () => z.boolean().nullish().transform((v) => v ?? false);
const num = () => z.coerce.number().nullish().transform((v) => v ?? 0);
const list = <T extends z.ZodType>(item: T) => z.array(item).nullish().transform((v) => v ?? []);
// A group of fields shown together in the CMS (an object); missing or empty → its defaults
const group = <T extends z.ZodRawShape>(shape: T) => z.object(shape).nullish().transform((v) => z.object(shape).parse(v ?? {}));
// A More sections list (the .pages.yml `sections` component). Checked by check:cms; src/lib/data.ts fills its blanks.
const sections = () => z.array(z.unknown()).nullish().transform((v) => v ?? []);

// A fixed section that fills itself from a collection: only its heading is edited
const heading = () => group({ show: z.boolean().nullish().transform((v) => v ?? true), eyebrow: text(), title: text(), intro: text() });
// The same without the text under the heading, for sections that show a link or the rating there
const headingOnly = () => group({ show: z.boolean().nullish().transform((v) => v ?? true), eyebrow: text(), title: text() });
const show = () => z.boolean().nullish().transform((v) => v ?? true);
const faq = () => group({ show: show(), eyebrow: text(), title: text(), items: list(z.object({ q: z.string(), a: text() })) });
const button = z.object({ label: text(), url: text(), style: text() });
const ref = () => text(); // a reference saved by the CMS: a path like src/content/services/gutters.json
const seo = () => group({ title: text(), description: text() });
const banner = () => group({ eyebrow: text(), title: text(), highlight: text(), intro: text(), photo: text() });

const services = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/services' }),
  schema: z.object({
    title: z.string(),
    summary: text(),
    price: text(),
    cardPhoto: text(),
    bannerPhoto: text(),
    featured: flag(),
    order: num(),
    group: text(),
    hidden: flag(),
    details: group({ show: show(), eyebrow: text(), title: text(), body: text(), photo: text(), photoAlt: text(), buttons: list(button) }),
    included: group({ show: show(), title: text(), items: list(z.string().nullish().transform((v) => v ?? '')).transform((v) => v.filter((i) => i.trim())) }),
    offers: headingOnly(),
    projects: headingOnly(),
    reviews: headingOnly(),
    faq: faq(),
    quote: group({ show: show(), title: text(), body: text(), form: ref() }),
    slug: text(),
    seo: seo(),
    layout: list(z.string()),
    extraSections: sections(),
  }),
});

// A date from the CMS's date picker, as 2027-04-30. Empty, or anything that isn't a date, is '' (no date), so a
// stray value can't show as "Invalid Date" or keep an offer up forever. A time after the day is dropped.
const date = () => z.union([z.string(), z.date()]).nullish().transform((v) => {
  const day = v instanceof Date ? v.toISOString() : (v ?? '').trim();
  return /^\d{4}-\d{2}-\d{2}/.test(day) ? day.slice(0, 10) : '';
});
const projects = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(), date: date(), photos: list(z.string().nullish().transform((v) => v ?? '')).transform((v) => v.filter(Boolean)),
    summary: text(), service: ref(), area: ref(), hidden: flag(),
  }),
});

const testimonials = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/testimonials' }),
  schema: z.object({ quote: z.string(), name: z.string(), detail: text(), rating: text(), service: ref(), area: ref(), featured: flag(), order: num(), hidden: flag() }),
});

const areas = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/areas' }),
  schema: z.object({ title: z.string(), headline: text(), region: text(), intro: text(), body: text(), services: list(z.string()), hidden: flag(), slug: text(), seo: seo() }),
});

const offers = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/offers' }),
  schema: z.object({
    title: z.string(), badge: text(), summary: text(), photo: text(), details: text(), finePrint: text(), ends: date(),
    buttonLabel: text(), buttonUrl: text(), services: list(z.string()), featured: flag(), order: num(), hidden: flag(), slug: text(),
  }),
});

const team = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/team' }),
  schema: z.object({ name: z.string(), role: text(), photo: text(), bio: text(), order: num(), hidden: flag() }),
});

// Extra pages (CMS → Pages → Extra pages): a simple fixed page at /<slug>/
const customPages = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/custom-pages' }),
  schema: z.object({ title: z.string(), slug: text(), hidden: flag(), hero: banner(), body: text(), photo: text(), photoAlt: text(), buttons: list(button), seo: seo(), extraSections: sections() }),
});

// Blog posts are Markdown files: settings at the top (frontmatter), the article below it.
const posts = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    slug: text(),
    date: z.coerce.date(),
    author: text(),
    summary: text(),
    cover: text(),
    coverAlt: text(),
    draft: flag(),
    seoDescription: text(),
  }),
});

// Forms (sent by Formspree). `fields` is a list of blocks: each item's `type` says which kind of field it is.
// Every setting is optional here so a half-filled field can't break the build; src/lib/data.ts skips
// fields that can't work (a dropdown with no options) and fills in sensible defaults.
const choices = () => list(z.string().nullish().transform((v) => (v ?? '').trim())).transform((v) => v.filter(Boolean));
const base = { label: text(), help: text(), required: flag(), width: text() };
const formField = z.discriminatedUnion('type', [
  z.object({ type: z.literal('heading'), label: text(), text: text() }),
  z.object({ type: z.literal('text'), ...base, placeholder: text() }),
  z.object({ type: z.literal('email'), ...base, placeholder: text() }),
  z.object({ type: z.literal('phone'), ...base, placeholder: text() }),
  z.object({ type: z.literal('number'), ...base, placeholder: text(), min: z.coerce.number().nullish(), max: z.coerce.number().nullish() }),
  z.object({ type: z.literal('date'), ...base }),
  z.object({ type: z.literal('paragraph'), ...base, placeholder: text() }),
  z.object({ type: z.literal('dropdown'), ...base, prompt: text(), options: choices() }),
  // A dropdown whose choices are the site's services (src/lib/data.ts fills them in), plus an optional last choice
  z.object({ type: z.literal('services'), ...base, prompt: text(), other: text() }),
  z.object({ type: z.literal('choice'), ...base, options: choices() }),
  z.object({ type: z.literal('checkboxes'), ...base, options: choices() }),
  z.object({ type: z.literal('rating'), ...base, from: z.coerce.number().nullish(), to: z.coerce.number().nullish(), lowLabel: text(), highLabel: text() }),
  z.object({ type: z.literal('agree'), label: text(), required: flag() }),
  z.object({ type: z.literal('file'), ...base, accept: text(), multiple: flag() }),
]);
const forms = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/forms' }),
  schema: z.object({
    title: z.string(),
    formId: text(),
    subject: text(),
    fields: list(formField),
    buttonLabel: text(),
    successTitle: text(),
    successMessage: text(),
    errorMessage: text(),
  }),
});

export const collections = { services, offers, projects, testimonials, areas, team, customPages, posts, forms };
