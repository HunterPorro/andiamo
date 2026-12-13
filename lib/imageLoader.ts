// Photos come straight from their hosts, sized by the host, so nothing is re-encoded on our server.
// Unsplash resizes from the w parameter. Wikimedia only serves a fixed set of thumbnail widths,
// and asking for any other width returns an error page instead of a photo.
const WIKI_WIDTHS = [330, 500, 960, 1280];

type LoaderArgs = { src: string; width: number; quality?: number };

export default function imageLoader({ src, width, quality }: LoaderArgs) {
  if (src.startsWith("https://images.unsplash.com/")) {
    const url = new URL(src);
    url.searchParams.set("w", String(Math.min(width, 2400)));
    url.searchParams.set("q", String(quality || 70));
    url.searchParams.set("auto", "format");
    if (!url.searchParams.has("fit")) url.searchParams.set("fit", "crop");
    return url.toString();
  }
  const thumb = /\/(\d+)px-([^/]+)$/.exec(src);
  if (thumb && /wikimedia\.org\/wikipedia\/commons\/thumb\//.test(src)) {
    const size = WIKI_WIDTHS.find((w) => w >= width) || WIKI_WIDTHS[WIKI_WIDTHS.length - 1];
    return src.replace(/\/\d+px-([^/]+)$/, `/${size}px-$1`) + `#w${width}`;
  }
  return src;
}
