import { type NextRequest } from "next/server";
import { familyHref } from "@/components/catalog";
import { priceContext } from "@/lib/settings";
import { partDiscount, priceIls, type PriceDiscount } from "@/domain/pricing";
import { allStale, isStale } from "@/domain/stale-price";
import { cardDiscount, quickSearch, searchSuggestions } from "@/lib/catalog";
import { getStaleSupplierCodes } from "@/lib/health";
import { cachedJson } from "@/lib/cache-headers";
import { normalizeSearch, parseQuickQuery, tokenIsPartName } from "@/lib/quick-query";

/** Fail fast instead of Vercel's 300 s default: every query stops at 8 s (src/db/index.ts). */
export const maxDuration = 15;

export type SearchResult = {
  id: string;
  href: string;
  title: string;
  image: string | null;
  supplierName: string;
  /** The suppliers' codes (their lead times, on the card the row becomes). */
  supplierCodes: string[];
  priceIls: number | null;
  maxPriceIls: number | null;
  fromPrice: boolean;
  /** The supplier's discount (goBILDA's הנחת FTC): its tag and the price before it, as on the cards. */
  discount: PriceDiscount | null;
  available: boolean | null;
  /** Orderable, but every offer ships later (בהזמנה מראש). */
  shipsLater: boolean;
  variantCount: number;
  /** Options to choose on the row (the family card's chips), when there is no single part to add. */
  optionKeys: string[];
  checkedAt: string;
  /**
   * The variant "+" adds: the exact SKU searched for, or the family's only part (the
   * cheapest in stock). Null when the family has options to choose.
   */
  variantId: string | null;
  sku: string | null;
};

export type SearchResponse = {
  results: SearchResult[];
  /** The search text the server used, without the quantity (and with a typo fixed, if it was). */
  q: string;
  qty: number;
  /** Set when a typo was fixed: what was searched instead ("kraken x60" for "krakn x60"). */
  corrected: string | null;
  /** With no results: titles close to the search, for "התכוונתם ל…". */
  suggestions: string[];
};

/**
 * Instant results for the search panel. Public, like the catalog. A trailing
 * "x4" is a quantity, unless the results show it's part of a name ("Kraken X60").
 * `?vendor=<code>` keeps to one vendor's parts and links to its offer (a store's search box).
 */
export async function GET(request: NextRequest) {
  const parsed = parseQuickQuery(normalizeSearch(request.nextUrl.searchParams.get("q") ?? ""));
  const rawVendor = request.nextUrl.searchParams.get("vendor") ?? "";
  const vendor = /^[a-z0-9-]{1,40}$/.test(rawVendor) ? rawVendor : "";
  if (parsed.q.length < 2) return cachedJson({ results: [], q: parsed.q, qty: 1, corrected: null, suggestions: [] } satisfies SearchResponse);

  // With a trailing "x4", the whole text (token included) is searched at the same time, so
  // finding out that "X60" was part of the name costs no second wait. Which one is used is
  // decided as before.
  const [first, withToken, rate, stale] = await Promise.all([
    quickSearch(parsed.q, vendor),
    parsed.token ? quickSearch(parsed.text, vendor) : null,
    priceContext(),
    getStaleSupplierCodes(),
  ]);
  let found = first;
  let q = parsed.q;
  let qty = parsed.qty;
  if (withToken && parsed.token && tokenIsPartName(parsed.token, first.rows.map((r) => r.title))) {
    found = withToken;
    q = parsed.text;
    qty = 1;
  }
  const rows = found.rows;
  const results: SearchResult[] = rows.map((r) => {
    // A supplier with no good sync for days has no price here: "המחיר ייבדק בהצעה" (M1). The exact SKU's
    // own supplier decides for it; otherwise every supplier of the row must be stale.
    const hidden = r.matchedVariant ? isStale(r.matchedVariant.supplierCode, stale) : allStale(r.supplierCodes, stale);
    const exact = r.matchedVariant && !hidden ? priceIls(r.matchedVariant.priceUsd, rate, r.matchedVariant.markup, r.matchedVariant.fixedIls) : null;
    const low = hidden ? null : (exact ?? priceIls(r.minListUsd, rate, 1));
    const high = hidden ? null : (exact ?? priceIls(r.maxListUsd, rate, 1));
    const discount = r.matchedVariant ? partDiscount(r.matchedVariant, rate, exact) : cardDiscount(r.discountInfo ?? undefined, low, rate);
    return {
      id: r.id,
      href: familyHref(r.slug, r.matchedVariant?.sku ?? null, vendor || null),
      title: r.title,
      image: r.image,
      supplierName: r.supplierNames.join(", "),
      supplierCodes: r.supplierCodes,
      priceIls: low,
      maxPriceIls: high,
      fromPrice: high !== null && high !== low,
      discount,
      available: r.available,
      shipsLater: r.shipsLater,
      variantCount: r.variantCount,
      optionKeys: r.optionKeys,
      checkedAt: new Date(r.lastSeenAt).toISOString(),
      variantId: r.matchedVariant?.id ?? r.onlyVariant?.id ?? null,
      sku: r.matchedVariant?.sku ?? r.onlyVariant?.sku ?? null,
    };
  });
  const suggestions = results.length === 0 ? await searchSuggestions(q) : [];
  return cachedJson({ results, q, qty, corrected: found.query !== q ? found.query : null, suggestions } satisfies SearchResponse);
}
