/**
 * Public catalog answers change once a day, when the sync runs (it then calls
 * /api/revalidate). The CDN keeps them an hour, so a keystroke rarely reaches the database,
 * and each carries the `catalog` cache tag: /api/revalidate deletes them by that tag
 * (expireCatalog in src/lib/expire-catalog.ts), so a new rate or price is served from the
 * first request after the sync. Should that purge ever miss, a stale copy is served for an
 * hour at most while a new one loads (it was a day until Dec 2026, when a product page and
 * the search disagreed on a price the morning after a rate change).
 */
export const PUBLIC_CACHE = "public, s-maxage=3600, stale-while-revalidate=3600";

/** The CDN tag on every public catalog answer, purged with the `catalog` cache tag. */
export const CATALOG_CDN_TAG = { "Vercel-Cache-Tag": "catalog" } as const;

export function cachedJson(body: unknown) {
  return Response.json(body, { headers: { "Cache-Control": PUBLIC_CACHE, ...CATALOG_CDN_TAG } });
}
