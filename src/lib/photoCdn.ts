/**
 * Stock photo ids → CDN URLs at a given crop.
 *
 * Posts name their photos by a bare id rather than a URL:
 *   "photo-1600210492486-…"  an Unsplash CDN id
 *   "pexels-5137986"          a Pexels photo id (the number in its page URL)
 *
 * Both CDNs resize and crop on the fly, so every caller gets a responsive
 * srcset instead of one full-size file. Returns undefined for anything else
 * (absolute URLs, local editorial photos), which callers pass through as-is.
 */
export function stockPhotoUrl(src: string, w: number, h: number, q = 72): string | undefined {
  if (src.startsWith('photo-')) {
    return `https://images.unsplash.com/${src}?w=${w}&h=${h}&fit=crop&crop=entropy&auto=format&q=${q}`;
  }
  const pexels = pexelsId(src);
  if (pexels) {
    return `https://images.pexels.com/photos/${pexels}/pexels-photo-${pexels}.jpeg?auto=compress&cs=tinysrgb&w=${w}&h=${h}&fit=crop`;
  }
  return undefined;
}

/** The numeric Pexels id from "pexels-5137986", or undefined. */
export function pexelsId(src: string): string | undefined {
  return /^pexels-(\d+)$/.exec(src)?.[1];
}
