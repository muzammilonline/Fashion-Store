/**
 * Build an Unsplash image URL from a photo id (the part after `photo-`).
 * The query string must match `images.remotePatterns` in next.config.ts;
 * next/image then resizes from this 2000px source.
 */
export function unsplash(photoId: string) {
  return `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=2000&q=80`;
}
