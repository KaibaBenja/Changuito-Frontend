"use client";

import { useEffect, useState } from "react";
import type { Product } from "@/lib/catalogo";

const PAGE_SIZE = 40;

export type PriceSort = "asc" | "desc";

/**
 * Búsqueda paginada de productos contra /api/catalogo/productos.
 * Mantiene la lista inicial sin filtrar y consulta al servidor cuando hay
 * búsqueda, categoría u orden distinto al inicial, para soportar catálogos grandes (SEPA).
 * El servidor ordena por precio: "asc" (más barato primero, el de la lista inicial) o "desc".
 */
export function useProductSearch({
  initialProducts,
  totalProducts,
}: {
  initialProducts: Product[];
  totalProducts: number;
}) {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [sort, setSort] = useState<PriceSort>("asc");
  const [unfilteredProducts, setUnfilteredProducts] = useState<Product[]>(initialProducts);
  const [remoteProducts, setRemoteProducts] = useState<Product[]>([]);
  const [remoteTotal, setRemoteTotal] = useState<number>(totalProducts);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const isFiltered = search.trim() !== "" || categoryId !== null || sort !== "asc";

  useEffect(() => {
    const trimmed = search.trim();
    if (!trimmed && !categoryId && sort === "asc") return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: "0", sort });
        if (trimmed) params.set("q", trimmed);
        if (categoryId) params.set("categoryId", categoryId);
        const res = await fetch(`/api/catalogo/productos?${params.toString()}`, { signal: controller.signal });
        if (!res.ok) return;
        const data = (await res.json()) as { items: Product[]; total: number };
        setRemoteProducts(data.items);
        setRemoteTotal(data.total);
      } catch {
        // Ignoramos aborts al seguir escribiendo
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, categoryId, sort]);

  async function loadMore() {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const current = isFiltered ? remoteProducts : unfilteredProducts;
      const params = new URLSearchParams({
        limit: String(PAGE_SIZE),
        offset: String(current.length),
        sort,
      });
      if (search.trim()) params.set("q", search.trim());
      if (categoryId) params.set("categoryId", categoryId);
      const res = await fetch(`/api/catalogo/productos?${params.toString()}`);
      if (!res.ok) return;
      const data = (await res.json()) as { items: Product[]; total: number };
      const appendUnique = (prev: Product[]) => {
        const seen = new Set(prev.map((p) => p.id));
        const next = [...prev];
        for (const item of data.items) {
          if (!seen.has(item.id)) next.push(item);
        }
        return next;
      };
      if (isFiltered) {
        setRemoteProducts(appendUnique);
        setRemoteTotal(data.total);
      } else {
        setUnfilteredProducts(appendUnique);
      }
    } finally {
      setLoadingMore(false);
    }
  }

  const products = isFiltered ? remoteProducts : unfilteredProducts;
  const total = isFiltered ? remoteTotal : totalProducts;
  const isLoading = isFiltered && loading;

  return {
    search,
    setSearch,
    categoryId,
    setCategoryId,
    sort,
    setSort,
    products,
    total,
    isLoading,
    loadingMore,
    loadMore,
    PAGE_SIZE,
  };
}