// BLOG — splits the posts into pages for /blog/ (page 1) and /blog/page/<n>/.
import { posts } from './data';

export const POSTS_PER_PAGE = 9;
export const postPages = Array.from({ length: Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE)) }, (_, i) =>
  posts.slice(i * POSTS_PER_PAGE, (i + 1) * POSTS_PER_PAGE));
