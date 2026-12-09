import type { MetadataRoute } from "next";
import { INFO_LINKS } from "@/domain/site-nav";
import { siteUrl } from "@/lib/site-url";
import { vendorHref } from "@/domain/vendors";
import { familyHref } from "@/lib/catalog-links";
import { catalogHref } from "@/lib/catalog-filters";
import { getFacets, getSitemapFamilies } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";

const SITE = siteUrl();

/**
 * Every page a search engine should know (Dec 9, 2026): the home page, the catalog, each vendor's
 * store, each category group and category that has parts, every visible product page with when it
 * last changed, and the info pages. Well under the 50,000 URLs one sitemap may hold (about 7,000
 * families), so no generateSitemaps. Each is its page's canonical URL.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ suppliers, categories }, families, { content }] = await Promise.all([getFacets(), getSitemapFamilies(), getSettings()]);
  // A group with no category that has parts has no page worth listing.
  const groups = content.categoryGroups.filter((g) => categories.some((c) => c.group === g.id));
  const pages = [
    "/",
    "/catalog",
    ...suppliers.map((v) => vendorHref(v.code)),
    ...groups.map((g) => catalogHref({ group: g.id })),
    ...categories.map((c) => catalogHref({ category: c.slug })),
    ...INFO_LINKS.map((l) => l.href),
  ].map((path): MetadataRoute.Sitemap[number] => ({ url: `${SITE}${path}` }));
  return [...pages, ...families.map((f) => ({ url: `${SITE}${familyHref(f.slug)}`, lastModified: f.lastModified }))];
}
