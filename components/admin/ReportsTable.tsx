"use client";

import { useState, useTransition } from "react";
import { publishPrice } from "@/app/actions/prices";
import { Toast, useToast } from "@/components/ui/Toast";
import { SUGGESTION_BADGE, SuggestionBadge } from "@/components/sugerencias/SuggestionBadge";
import { setSuggestionStatus, useSuggestions } from "@/hooks/useSuggestions";
import type { Price, Product } from "@/lib/catalogo";
import type { Retail } from "@/lib/comercios";
import { formatDate, formatPrice, normalizeText } from "@/lib/format";
import { SUGGESTION_STATUS, type SuggestionStatus } from "@/lib/sugerencias";

export function ReportsTable({ products, prices, retails }: {
  products: Product[];
  prices: Price[];
  retails: Retail[];
}) {
  const suggestions = useSuggestions();
  const [status, setStatus] = useState<SuggestionStatus | null>(SUGGESTION_STATUS.pending);
  const [query, setQuery] = useState("");
  const [toast, showToast] = useToast();
  const [saving, startTransition] = useTransition();

  if (!suggestions) {
    return <span aria-busy="true" aria-label="Cargando los reportes" className="h-72 animate-pulse rounded-2xl bg-white/70 dark:bg-white/10" />;
  }

  const priceById = new Map(prices.map((p) => [p.id, p]));
  const q = normalizeText(query.trim());
  const rows = suggestions.flatMap((suggestion) => {
    const price = priceById.get(suggestion.priceId);
    const product = price && products.find((p) => p.id === price.productId);
    const retail = price && retails.find((r) => r.id === price.retailId);
    if (!price || !product || !retail) return [];
    if (status !== null && suggestion.status !== status) return [];
    if (q && !normalizeText(`${product.name} ${retail.name}`).includes(q)) return [];
    return [{ suggestion, price, product, retail }];
  });

  // Con el backend: PUT /reports/{id} con { status, description } desde un Server Action
  function approve(id: string, priceId: string, value: number, productName: string) {
    startTransition(async () => {
      // Primero el precio: si falla, la sugerencia sigue pendiente y se puede reintentar
      const { ok } = await publishPrice(priceId, value).catch(() => ({ ok: false }));
      if (!ok) return showToast("No se pudo actualizar el precio. Probá de nuevo.");
      setSuggestionStatus(id, SUGGESTION_STATUS.approved);
      showToast(`Precio de ${productName} actualizado a ${formatPrice(value)}`);
    });
  }

  function reject(id: string, productName: string) {
    setSuggestionStatus(id, SUGGESTION_STATUS.rejected);
    showToast(`Sugerencia de ${productName} rechazada`);
  }

  const chip = (active: boolean) =>
    `flex min-h-9 items-center rounded-full border px-3 text-xs font-semibold transition-colors ${
      active ? "border-verde bg-verde text-white" : "border-borde dark:border-noche-borde bg-white dark:bg-superficie text-texto-suave dark:text-noche-suave hover:border-verde dark:hover:border-menta hover:text-verde dark:hover:text-menta"}`;
  const filters: [SuggestionStatus | null, string][] = [
    [null, "Todas"],
    ...Object.values(SUGGESTION_STATUS).map((value): [SuggestionStatus, string] => [value, SUGGESTION_BADGE[value].filter]),
  ];

  return (
    <section aria-label="Sugerencias de precio" className="appear rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex-[1_1_240px] sm:max-w-sm">
          <span className="sr-only">Buscar por producto o comercio</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar producto o comercio…"
            className="h-11 w-full rounded-xl border border-borde dark:border-noche-borde px-3.5 outline-verde focus:outline-2" />
        </label>
        <div role="group" aria-label="Filtrar por estado" className="flex flex-wrap gap-1.5">
          {filters.map(([value, label]) => (
            <button key={label} type="button" aria-pressed={status === value} onClick={() => setStatus(value)}
              className={chip(status === value)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {rows.length > 0 ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-xs text-texto-suave dark:text-noche-suave">
              <tr className="border-b border-borde dark:border-noche-borde">
                {["Producto", "Comercio", "Publicado", "Sugerido", "Descripción", "Estado", "Acciones"].map((h) => (
                  <th key={h} scope="col" className="px-2 py-2 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-borde dark:divide-noche-borde">
              {rows.map(({ suggestion, price, product, retail }) => (
                <tr key={suggestion.id}>
                  <th scope="row" className="px-2 py-3 font-bold">{product.name}</th>
                  <td className="px-2 py-3 text-texto-suave dark:text-noche-suave">{retail.name} · {retail.zone}</td>
                  <td className="px-2 py-3 tabular-nums">{formatPrice(price.value)}</td>
                  <td className="px-2 py-3">
                    <span className="rounded-md bg-mostaza px-2 py-1 text-xs font-bold tabular-nums text-[#3A2A08]">{formatPrice(suggestion.newValue)}</span>
                  </td>
                  <td className="max-w-56 px-2 py-3 text-xs text-texto-suave dark:text-noche-suave">
                    {suggestion.description ?? "—"} · <span suppressHydrationWarning>{formatDate(suggestion.createdAt)}</span>
                  </td>
                  <td className="px-2 py-3"><SuggestionBadge status={suggestion.status} /></td>
                  <td className="px-2 py-3">
                    {suggestion.status === SUGGESTION_STATUS.pending && (
                      <div className="flex gap-2">
                        <button type="button" disabled={saving}
                          onClick={() => approve(suggestion.id, price.id, suggestion.newValue, product.name)}
                          aria-label={`Aceptar sugerencia de ${product.name} en ${retail.name}`}
                          className="h-9 rounded-[10px] bg-verde px-3 text-xs font-bold text-white hover:bg-verde-oscuro disabled:opacity-60">Aceptar</button>
                        <button type="button" disabled={saving}
                          onClick={() => reject(suggestion.id, product.name)}
                          aria-label={`Rechazar sugerencia de ${product.name} en ${retail.name}`}
                          className="h-9 rounded-[10px] border border-naranja-texto px-3 text-xs font-bold text-naranja-texto dark:text-naranja-claro hover:bg-naranja/10 disabled:opacity-60">Rechazar</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="py-10 text-center text-sm text-texto-suave dark:text-noche-suave">No hay sugerencias para mostrar.</p>
      )}
      <Toast message={toast} />
    </section>
  );
}
