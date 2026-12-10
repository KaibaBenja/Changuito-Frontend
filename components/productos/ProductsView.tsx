"use client";

import { useSearchParams } from "next/navigation";
import { useDeferredValue, useState } from "react";
import { ProductCard } from "@/components/productos/ProductCard";
import { SearchIcon } from "@/components/ui/Icons";
import { CATEGORY_ICON, type Category, type Product } from "@/lib/catalogo";
import { normalizeText, plural } from "@/lib/format";

export function ProductsView({ products, categories, best, retailCounts }: {
  products: Product[];
  categories: Category[];
  best: Record<string, number>;
  retailCounts: Record<string, number>;
}) {
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [categoryId, setCategoryId] = useState(params.get("categoria") ?? "");

  // Si la URL cambia desde afuera (por ejemplo, el enlace del menú), los filtros la siguen
  const urlKey = params.toString();
  const [seenUrlKey, setSeenUrlKey] = useState(urlKey);
  if (urlKey !== seenUrlKey) {
    setSeenUrlKey(urlKey);
    setQuery(params.get("q") ?? "");
    setCategoryId(params.get("categoria") ?? "");
  }

  function updateFilters(nextQuery: string, nextCategory: string) {
    setQuery(nextQuery);
    setCategoryId(nextCategory);
    const next = new URLSearchParams();
    if (nextQuery) next.set("q", nextQuery);
    if (nextCategory) next.set("categoria", nextCategory);
    // replaceState: guarda los filtros en la URL sin pedir la página de nuevo ni llenar el historial
    window.history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname);
  }

  const q = normalizeText(useDeferredValue(query).trim());
  const visible = products.filter((p) =>
    (!categoryId || p.categoryId === categoryId) &&
    (!q || normalizeText(`${p.name} ${p.brand}`).includes(q)));
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));

  const chip = (active: boolean) =>
    `flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors ${
      active ? "border-verde bg-verde text-white" : "border-borde dark:border-noche-borde bg-white dark:bg-superficie text-texto-suave dark:text-noche-suave hover:border-verde dark:hover:border-menta hover:text-verde dark:hover:text-menta"}`;

  return (
    <>
      <div className="appear flex flex-col gap-3 [animation-delay:60ms]">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative max-w-[480px] flex-[1_1_280px]">
            <label htmlFor="buscar-en-productos" className="sr-only">Buscar productos</label>
            <SearchIcon size={18} className="absolute left-3.5 top-[15px] text-texto-suave dark:text-noche-suave" />
            <input id="buscar-en-productos" type="search" value={query}
              onChange={(e) => updateFilters(e.target.value, categoryId)} placeholder="Buscar producto o marca…"
              className="h-12 w-full rounded-xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie pl-10.5 pr-3.5 outline-verde focus:outline-2" />
          </div>
          <span className="text-sm text-texto-suave dark:text-noche-suave" aria-live="polite">{plural(visible.length, "producto", "productos")}</span>
        </div>
        <div role="group" aria-label="Filtrar por categoría" className="flex flex-wrap gap-1.5">
          <button type="button" aria-pressed={!categoryId} onClick={() => updateFilters(query, "")} className={chip(!categoryId)}>
            Todas
          </button>
          {categories.map((c) => (
            <button key={c.id} type="button" aria-pressed={categoryId === c.id}
              onClick={() => updateFilters(query, c.id)} className={chip(categoryId === c.id)}>
              <span aria-hidden="true">{CATEGORY_ICON[c.id] ?? "🛒"}</span> {c.name}
            </button>
          ))}
        </div>
      </div>

      {visible.length > 0 ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">
          {visible.map((product, i) => (
            <ProductCard key={product.id} product={product} index={i}
              categoryName={categoryName.get(product.categoryId) ?? "Sin categoría"}
              bestPrice={best[product.id]} retailCount={retailCounts[product.id] ?? 0} />
          ))}
        </ul>
      ) : (
        <div className="appear flex flex-col items-center gap-2.5 rounded-2xl border border-dashed border-borde dark:border-noche-borde bg-white dark:bg-superficie px-6 py-10 text-center">
          <p className="text-[17px] font-bold">No encontramos productos</p>
          <p className="text-sm text-texto-suave dark:text-noche-suave">Probá con otra búsqueda o categoría.</p>
          <button type="button" onClick={() => updateFilters("", "")}
            className="mt-2 h-11 rounded-[10px] bg-verde px-5 text-sm font-bold text-white hover:bg-verde-oscuro">
            Limpiar filtros
          </button>
        </div>
      )}
    </>
  );
}
