"use client";

import Link from "next/link";
import { useMemo, type CSSProperties } from "react";
import type { ReportTarget } from "@/components/comparar/ReportPriceModal";
import { AlertIcon, ChevronDownIcon, ClockIcon, FlagIcon, MapPinIcon, NavigationIcon, StoreIcon, TrophyIcon } from "@/components/ui/Icons";
import { ProductThumb } from "@/components/ui/ProductThumb";
import type { Price, Product } from "@/lib/catalogo";
import { directionsUrl, retailAddress } from "@/lib/comercios";
import { linesForRetail, type RetailComparison } from "@/lib/comparacion";
import { formatDateTime, formatDistance, formatPrice } from "@/lib/format";
import type { ShoppingListItem } from "@/lib/listas";

export function RetailCard({ comparison: c, rank, items, prices, products, expanded, onToggle, onReport }: {
  comparison: RetailComparison;
  rank: number;
  items: ShoppingListItem[];
  prices: Price[];
  products: Product[];
  expanded: boolean;
  onToggle: () => void;
  onReport: (target: ReportTarget) => void;
}) {
  const { retail } = c;
  const lines = useMemo(() => (expanded ? linesForRetail(items, retail.id, prices, products) : []), [expanded, items, retail.id, prices, products]);
  const complete = c.availableCount === c.totalCount;
  const panelId = `detalle-${retail.id}`;

  let summary: string;
  if (c.availableCount === 0) summary = "Sin precios para los productos de esta lista";
  else if (!c.comparable) summary = `Le faltan precios de ${c.missing.length} ${c.missing.length === 1 ? "producto" : "productos"}: no entra en el ranking`;
  else if (c.cheapest) summary = complete ? "Es la opción más económica para la lista completa" : "Es la opción más económica con los precios disponibles";
  else if (c.savingsVsMax > 0) summary = `Pagás ${formatPrice(c.savingsVsMax)} menos que en el más caro (${c.savingsPercent.toFixed(0)}%)`;
  else summary = "Es el más caro de la comparación";

  return (
    <article className={`list-card overflow-hidden rounded-2xl border bg-white dark:bg-superficie transition-shadow ${
      c.cheapest ? "border-verde/50 dark:border-menta/50 ring-1 ring-verde/15 dark:ring-menta/15" : "border-borde dark:border-noche-borde"} ${expanded ? "shadow-[0_10px_24px_rgba(8,90,46,.10)]" : ""}`}
      style={{ "--i": rank - 1 } as CSSProperties}>
      <button type="button" onClick={onToggle} aria-expanded={expanded} aria-controls={panelId} className="w-full text-left">
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
          <span className={`grid size-10 shrink-0 place-items-center rounded-xl font-titulo text-sm font-extrabold ${
            c.cheapest ? "bg-mostaza text-verde" : "bg-crema dark:bg-elevado text-texto-suave dark:text-noche-suave"}`}>
            {c.cheapest ? <TrophyIcon size={18} /> : rank}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate font-titulo text-[17px] font-extrabold">{retail.name}</h3>
              {c.cheapest && <span className="rounded-md bg-verde px-2 py-0.5 text-[11px] font-bold text-white">Más económico</span>}
              {c.distanceKm != null && (
                <span className="rounded-full bg-mostaza/40 px-2 py-0.5 text-[11px] font-bold tabular-nums text-verde-oscuro dark:text-menta">
                  {formatDistance(c.distanceKm)}
                </span>
              )}
            </div>
            <p className="mt-0.5 flex items-center gap-1 text-[13px] text-texto-suave dark:text-noche-suave">
              <MapPinIcon size={14} /> {retailAddress(retail)} · {retail.zone}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11.5px]">
              <span className={`rounded-md px-2 py-0.5 font-semibold ${complete ? "bg-verde/10 dark:bg-menta/10 text-verde dark:text-menta" : "bg-naranja/15 text-naranja-texto dark:text-naranja-claro"}`}>
                {c.availableCount}/{c.totalCount} con precio
              </span>
              {retail.dataSource && <span className="rounded-md bg-crema dark:bg-elevado px-2 py-0.5 font-semibold text-texto-suave dark:text-noche-suave">{retail.dataSource}</span>}
              <span className="flex items-center gap-1 text-texto-suave dark:text-noche-suave">
                <ClockIcon size={12} />
                <span suppressHydrationWarning>{c.updatedAt ? `Actualizado ${formatDateTime(c.updatedAt)}` : "Sin datos de actualización"}</span>
              </span>
            </div>
          </div>

          <div className="flex items-end justify-between gap-4 sm:flex-col sm:items-end sm:gap-1">
            <div className="sm:text-right">
              <p className="font-titulo text-[26px] font-extrabold leading-none tabular-nums text-verde dark:text-menta">
                {c.availableCount > 0 ? formatPrice(c.total) : "—"}
              </p>
              <p className="mt-1 text-[11px] text-texto-suave dark:text-noche-suave">total estimado</p>
            </div>
            <span className={`grid size-8 place-items-center rounded-full transition-transform duration-300 ${expanded ? "rotate-180 bg-verde/10 dark:bg-menta/10 text-verde dark:text-menta" : "bg-crema dark:bg-elevado text-texto-suave dark:text-noche-suave"}`}>
              <ChevronDownIcon size={16} />
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-borde/70 dark:border-noche-borde/70 bg-crema/40 dark:bg-elevado/40 px-4 py-2.5 text-xs sm:px-5">
          <span className={c.cheapest || c.savingsVsMax > 0 ? "text-verde dark:text-menta" : "text-texto-suave dark:text-noche-suave"}>{summary}</span>
          {c.missing.length > 0 && (
            <span className="flex items-center gap-1 font-semibold text-naranja-texto dark:text-naranja-claro"><AlertIcon size={14} /> {c.missing.length} sin precio</span>
          )}
        </div>
      </button>

      {expanded && (
        <div id={panelId} className="appear border-t border-borde dark:border-noche-borde p-4 sm:p-5">
          <div className="overflow-x-auto rounded-xl border border-borde dark:border-noche-borde">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-crema/60 dark:bg-elevado/60 text-left text-[11px] uppercase tracking-wide text-texto-suave dark:text-noche-suave">
                <tr>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Producto</th>
                  <th scope="col" className="px-3 py-2.5 text-center font-semibold">Cant.</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">Precio unit.</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">Subtotal</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Fuente</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {lines.map((line) => (
                  <tr key={line.product.id} className={`border-t border-borde/70 dark:border-noche-borde/70 ${line.price ? "" : "bg-crema/30 dark:bg-elevado/30"}`}>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2.5">
                        <ProductThumb product={line.product} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{line.product.name}</p>
                          <p className="truncate text-[11px] text-texto-suave dark:text-noche-suave">{line.product.brand} · {line.product.unitOfMeasurement}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-center tabular-nums">{line.amount}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {line.price ? formatPrice(line.price.value) : <span className="text-naranja-texto dark:text-naranja-claro">Sin precio</span>}
                    </td>
                    <td className="px-3 py-2 text-right font-bold tabular-nums">{line.subtotal !== null ? formatPrice(line.subtotal) : "—"}</td>
                    <td className="px-3 py-2 text-xs text-texto-suave dark:text-noche-suave">{line.price?.source ?? "—"}</td>
                    <td className="px-3 py-2 text-right">
                      {line.price && line.price.id && (
                        <button type="button" onClick={() => onReport({ product: line.product, retail, price: line.price! })}
                          className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-texto-suave dark:text-noche-suave hover:bg-naranja/10 hover:text-naranja-texto dark:hover:text-naranja-claro">
                          <FlagIcon size={14} /> Reportar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              <Link href={`/comercios/${retail.id}`}
                className="flex h-10 items-center gap-1.5 rounded-lg border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-3 text-[13px] font-semibold hover:bg-crema dark:hover:bg-elevado">
                <StoreIcon size={15} /> Ver comercio y reseñas
              </Link>
              <a href={directionsUrl(retail)} target="_blank" rel="noreferrer"
                className="flex h-10 items-center gap-1.5 rounded-lg border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-3 text-[13px] font-semibold hover:bg-crema dark:hover:bg-elevado">
                <NavigationIcon size={15} /> Cómo llegar
              </a>
            </div>
            <p className="text-sm font-bold tabular-nums">Total con precios disponibles: {formatPrice(c.total)}</p>
          </div>
        </div>
      )}
    </article>
  );
}
