"use client";

import { useMemo, useState } from "react";
import { countLocalities, filterCatalog, hasActiveFilters, uniqueValues } from "@/lib/catalog";
import { CATEGORIES, REGIONS, TECHNIQUES } from "@/lib/constants";
import { productService } from "@/services/productService";
import { useAsync } from "@/hooks/use-async";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import type { ProductQuery } from "@/types/product";

const merge = (base: readonly string[], found: string[], selected: string) =>
  Array.from(new Set([...base, ...found, ...(selected ? [selected] : [])]));

export function useCatalog() {
  const [text, setText] = useState("");
  const [category, setCategory] = useState("");
  const [technique, setTechnique] = useState("");
  const [region, setRegion] = useState("");

  const q = useDebouncedValue(text, 300);
  const query = useMemo<ProductQuery>(() => ({ q, category, technique, region }), [q, category, technique, region]);

  const { data, error, loading, reload } = useAsync(() => productService.list(query), [query]);

  // Só entra na vitrine o que está publicado e tem estoque; o filtro local reforça a busca do servidor.
  const products = useMemo(() => filterCatalog(data ?? [], query), [data, query]);

  const facets = useMemo(
    () => ({
      categories: merge(CATEGORIES, uniqueValues(products, "category"), category),
      techniques: merge(TECHNIQUES, uniqueValues(products, "technique"), technique),
      regions: merge(REGIONS, uniqueValues(products, "region"), region),
    }),
    [products, category, technique, region],
  );

  const clearFilters = () => {
    setText("");
    setCategory("");
    setTechnique("");
    setRegion("");
  };

  return {
    products,
    isLoading: loading,
    error: error ? "Não foi possível carregar as obras do acervo." : null,
    reload,
    text,
    setText,
    filters: { category, technique, region },
    setCategory,
    setTechnique,
    setRegion,
    facets,
    clearFilters,
    hasActiveFilters: hasActiveFilters({ q: text, category, technique, region }),
    activeFilterCount: [category, technique, region].filter(Boolean).length,
    localities: countLocalities(products),
  };
}
