import "server-only";
import { dangerouslyDeleteByTag } from "@vercel/functions";
import { revalidateTag } from "next/cache";

/**
 * Throws away the cached catalog and settings so the next request renders new prices, for the
 * callers that aren't Server Actions (those use updateTag): the nightly sync's /api/revalidate and
 * the watchdog when a vendor turns stale.
 *
 * `{ expire: 0 }`, not `"max"` (Dec 9, 2026): with "max" the first visit after the sync got
 * yesterday's page, and on a site this quiet the first visit is often the only one, so a product
 * page showed the old rate (₪241) while the search showed the new one (₪237) and the cart kept
 * the old price. Now the first visitor of each page waits for one render instead.
 * `settings` goes too: priceContext() is cached under both tags.
 * The CDN copies of the public API answers (tagged `catalog` by cachedJson) are deleted by the same
 * tag; on Vercel revalidateTag already purges the CDN, so this is a no-op elsewhere and a guarantee there.
 */
export async function expireCatalog() {
  revalidateTag("catalog", { expire: 0 });
  revalidateTag("settings", { expire: 0 });
  try {
    await dangerouslyDeleteByTag("catalog");
  } catch (error) {
    // revalidateTag above has already purged the CDN on Vercel; this one is the guarantee.
    console.warn("[expireCatalog] CDN delete by tag failed", error);
  }
}
