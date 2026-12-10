"use client";

import Link from "next/link";
import { useState } from "react";
import { Changuito } from "@/components/auth/Changuito";
import { ProductThumb } from "@/components/ui/ProductThumb";
import { useSuggestions } from "@/hooks/useSuggestions";
import type { Price, Product } from "@/lib/catalogo";
import type { Retail } from "@/lib/comercios";
import { formatDate, formatPrice, plural } from "@/lib/format";
import { SUGGESTION_STATUS, type SuggestionStatus } from "@/lib/sugerencias";

const STATUS: Record<SuggestionStatus, { label: string; filter: string; className: string }> = {
  [SUGGESTION_STATUS.pending]: { label: "Pendiente", filter: "Pendientes", className: "bg-mostaza text-[#3A2A08]" },
  [SUGGESTION_STATUS.approved]: { label: "Aprobada", filter: "Aprobadas", className: "bg-verde text-white" },
  [SUGGESTION_STATUS.rejected]: { label: "Rechazada", filter: "Rechazadas", className: "bg-naranja/15 text-naranja-texto" },
};

export function SuggestionsView({ products, prices, retails }: {
  products: Product[];
  prices: Price[];
  retails: Retail[];
}) {
  const suggestions = useSuggestions();
  const [status, setStatus] = useState<SuggestionStatus | null>(null);

  if (!suggestions) {
    return <span aria-busy="true" aria-label="Cargando tus sugerencias" className="h-72 animate-pulse rounded-2xl bg-white/70" />;
  }

  // El backend solo manda priceId: el producto y el comercio se buscan en el catálogo
  const priceById = new Map(prices.map((p) => [p.id, p]));
  const rows = suggestions.flatMap((suggestion) => {
    const price = priceById.get(suggestion.priceId);
    const product = price && products.find((p) => p.id === price.productId);
    const retail = price && retails.find((r) => r.id === price.retailId);
    return price && product && retail ? [{ suggestion, price, product, retail }] : [];
  });
  const visible = rows.filter((r) => status === null || r.suggestion.status === status);

  const chip = (active: boolean) =>
    `flex min-h-9 items-center rounded-full border px-3 text-xs font-semibold transition-colors ${
      active ? "border-verde bg-verde text-white" : "border-borde bg-white text-texto-suave hover:border-verde hover:text-verde"}`;

  return (
    <>
      <div className="appear flex flex-wrap items-center gap-3 [animation-delay:60ms]">
        <div role="group" aria-label="Filtrar por estado" className="flex flex-wrap gap-1.5">
          <button type="button" aria-pressed={status === null} onClick={() => setStatus(null)} className={chip(status === null)}>
            Todas
          </button>
          {Object.values(SUGGESTION_STATUS).map((value) => (
            <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)}
              className={chip(status === value)}>
              {STATUS[value].filter}
            </button>
          ))}
        </div>
        <span className="text-sm text-texto-suave" aria-live="polite">{plural(visible.length, "sugerencia", "sugerencias")}</span>
      </div>

      {visible.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {visible.map(({ suggestion, price, product, retail }) => (
            <li key={suggestion.id} className="appear flex flex-col gap-3 rounded-2xl border border-borde bg-white p-5">
              <div className="flex items-start gap-3">
                <ProductThumb product={product} />
                <div className="min-w-0 flex-1">
                  <h2 className="font-titulo text-[17px] font-extrabold leading-tight">
                    <Link href={`/productos/${product.id}`} className="hover:text-verde hover:underline">{product.name}</Link>
                  </h2>
                  <p className="text-[13px] text-texto-suave">{retail.name} · <span suppressHydrationWarning>{formatDate(suggestion.createdAt)}</span></p>
                </div>
                <span className={`rounded-md px-2 py-1 text-xs font-bold ${STATUS[suggestion.status].className}`}>
                  {STATUS[suggestion.status].label}
                </span>
              </div>
              <dl className="flex flex-wrap gap-x-8 gap-y-2 border-t border-dashed border-borde pt-3">
                <div>
                  <dt className="text-xs text-texto-suave">Tu sugerencia</dt>
                  <dd className="font-titulo text-xl font-extrabold tabular-nums text-verde">{formatPrice(suggestion.newValue)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-texto-suave">Precio publicado</dt>
                  <dd className="font-titulo text-xl font-extrabold tabular-nums">{formatPrice(price.value)}</dd>
                </div>
              </dl>
              {suggestion.description && <p className="text-sm text-texto-suave">“{suggestion.description}”</p>}
            </li>
          ))}
        </ul>
      ) : (
        <div className="appear flex flex-col items-center gap-2.5 rounded-2xl border border-dashed border-borde bg-white px-6 py-10 text-center">
          <Changuito state="idle" className="h-auto w-32" />
          <p className="text-[17px] font-bold">{status === null ? "Todavía no sugeriste precios" : "No hay sugerencias en este estado"}</p>
          <p className="text-sm text-texto-suave">Si ves otro precio en la góndola, sugerilo desde la página del producto.</p>
        </div>
      )}
    </>
  );
}
