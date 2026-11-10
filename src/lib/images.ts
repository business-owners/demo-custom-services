// Maps the image paths stored by the CMS (e.g. "/src/assets/images/teamwork.webp")
// to Astro image objects, so every photo gets resized and converted automatically.
import type { ImageMetadata } from 'astro';

const files = import.meta.glob<{ default: ImageMetadata }>('/src/assets/images/**/*.{png,jpg,jpeg,webp,avif,gif}', { eager: true });

// Responsive widths to generate, never larger than the original image
export const widthsFor = (image: ImageMetadata, wanted: number[]) => {
  const fit = wanted.filter((w) => w < image.width);
  return [...fit, image.width];
};

export const resolveImage =(path: string | undefined | null): ImageMetadata | null => {
  if (!path) return null;
  const key = path.startsWith('/') ? path : `/${path}`;
  return files[key]?.default ?? null;
};
