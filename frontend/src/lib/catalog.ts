import { normalizeText } from "@/lib/text";
import type { Product, ProductQuery } from "@/types/product";

export const isPublished = (p: Product): boolean =>
  p.active !== false && (p.moderationStatus ?? "approved") === "approved";

/** Estoque disponível: a API envia `quantity`; `stock` cobre dados já normalizados. */
export const stockOf = (p: { quantity?: number; stock?: number }): number => {
  const value = p.quantity ?? p.stock;
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, value)
    : 0;
};

export const isPurchasable = (p: Product): boolean =>
  isPublished(p) && stockOf(p) > 0;

function searchableText(p: Product): string {
  const artisanName =
     p.artisan ? p.artisan : "Acervo";

  return normalizeText(
    [
      p.id,
      p.name,
      p.description,
      p.story,
      p.category,
      p.technique,
      p.region,
      p.location,
      artisanName,
    ].join(" "),
  );
}

export function filterCatalog(
  products: Product[],
  query: ProductQuery,
): Product[] {
  const terms = normalizeText(query.q).split(/\s+/).filter(Boolean);

  return products.filter((p) => {
    if (!isPublished(p)) return false;
    if (query.category && p.category !== query.category) return false;
    if (query.technique && p.technique !== query.technique) return false;
    if (query.region && p.region !== query.region) return false;
    if (terms.length === 0) return true;
    const haystack = searchableText(p);
    return terms.every((term) => haystack.includes(term));
  });
}

export const hasActiveFilters = (q: ProductQuery): boolean =>
  !!(q.q?.trim() || q.category || q.technique || q.region);

export function uniqueValues(
  products: Product[],
  key: "category" | "technique" | "region",
): string[] {
  return Array.from(
    new Set(products.map((p) => p[key]).filter((v): v is string => !!v)),
  ).sort((a, b) => a.localeCompare(b, "pt-BR"));
}

export function countLocalities(products: Product[]): number {
  return new Set(products.map((p) => p.location).filter(Boolean)).size;
}