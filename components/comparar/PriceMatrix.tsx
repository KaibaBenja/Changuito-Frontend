"use client";

import type { ReportTarget } from "@/components/comparar/ReportPriceModal";
import { FlagIcon, InfoIcon } from "@/components/ui/Icons";
import { ProductThumb } from "@/components/ui/ProductThumb";
import type { Price, Product } from "@/lib/catalogo";
import type { Retail } from "@/lib/comercios";
import { findPrice, priceIndex } from "@/lib/comparacion";
import { formatPrice } from "@/lib/format";
import type { ShoppingListItem } from "@/lib/listas";

/** Tabla producto × comercio. El precio más bajo de cada fila va en verde. */
export function PriceMatrix({ items, retails, prices, products, onReport }: {
  items: ShoppingListItem[];
  retails: Retail[];
  prices: Price[];
  products: Product[];
  onReport: (target: ReportTarget) => void;
}) {
  const index = priceIndex(prices);
  const canReport = prices.some((p) => Boolean(p.id));
  const productById = new Map(products.map((p) => [p.id, p]));
  const rows = items.flatMap((item) => {
    const product = productById.get(item.productId);
    if (!product) return [];
    const cells = retails.map((retail) => findPrice(index, product.id, retail.id));
    const values = cells.filter((p): p is Price => p !== null).map((p) => p.value);
    return [{ item, product, cells, min: values.length ? Math.min(...values) : null }];
  });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3 text-xs text-texto-suave dark:text-noche-suave">
        <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-verde/15 dark:bg-menta/15 ring-1 ring-verde/40 dark:ring-menta/40" /> Precio más bajo de la fila</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-crema dark:bg-elevado" /> Sin precio publicado</span>
        {canReport && <span className="ml-auto flex items-center gap-1"><InfoIcon size={14} /> Tocá un precio para reportarlo</span>}
      </div>

      <div className="overflow-hidden rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie">
        <div className="max-h-[70vh] overflow-auto">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">Precio de cada producto en cada comercio</caption>
            <thead className="sticky top-0 z-20">
              <tr>
                <th scope="col" className="sticky left-0 z-30 min-w-[220px] border-b border-r border-borde dark:border-noche-borde bg-[#F7F1EA] dark:bg-superficie px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-texto-suave dark:text-noche-suave">
                  Producto
                </th>
                {retails.map((r) => (
                  <th key={r.id} scope="col" className="min-w-[130px] border-b border-borde dark:border-noche-borde bg-[#F7F1EA] dark:bg-superficie px-3 py-3 text-center text-xs font-semibold">
                    <span className="block truncate">{r.name}</span>
                    <span className="block truncate text-[11px] font-normal text-texto-suave dark:text-noche-suave">{r.zone}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ item, product, cells, min }) => (
                <tr key={product.id} className="group">
                  <th scope="row" className="sticky left-0 z-10 border-b border-r border-borde/70 dark:border-noche-borde/70 bg-white dark:bg-superficie px-4 py-2.5 text-left font-normal group-hover:bg-[#FBF7F2] dark:group-hover:bg-elevado/50">
                    <div className="flex items-center gap-2.5">
                      <ProductThumb product={product} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold">{product.name}</p>
                        <p className="truncate text-[11px] text-texto-suave dark:text-noche-suave">{product.brand} · x{item.amount}</p>
                      </div>
                    </div>
                  </th>
                  {cells.map((price, i) => {
                    const cheapest = price !== null && price.value === min;
                    return (
                      <td key={retails[i].id} className={`border-b border-borde/70 dark:border-noche-borde/70 px-2 py-2 text-center ${cheapest ? "bg-verde/10 dark:bg-menta/10" : "group-hover:bg-[#FBF7F2] dark:group-hover:bg-elevado/50"}`}>
                        {price ? (
                          price.id ? (
                            <button type="button" onClick={() => onReport({ product, retail: retails[i], price })}
                              aria-label={`${formatPrice(price.value)} en ${retails[i].name}${cheapest ? ", el más barato" : ""}. Reportar precio`}
                              className={`inline-flex h-9 items-center gap-1 rounded-lg px-2 tabular-nums hover:bg-white dark:hover:bg-elevado hover:shadow-sm ${cheapest ? "font-bold text-verde dark:text-menta" : "font-medium"}`}>
                              {formatPrice(price.value)}
                              <FlagIcon size={12} className="opacity-0 transition-opacity group-hover:opacity-50" />
                            </button>
                          ) : (
                            <span className={`inline-flex h-9 items-center px-2 tabular-nums ${cheapest ? "font-bold text-verde dark:text-menta" : "font-medium"}`}>
                              {formatPrice(price.value)}
                            </span>
                          )
                        ) : (
                          <span className="text-xs italic text-naranja-texto dark:text-naranja-claro">Sin precio</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" className="sticky left-0 z-10 border-r border-t border-borde dark:border-noche-borde bg-[#F7F1EA] dark:bg-superficie px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide">
                  Total de la lista
                </th>
                {retails.map((r, i) => {
                  const total = rows.reduce((sum, row) => sum + (row.cells[i] ? row.cells[i]!.value * row.item.amount : 0), 0);
                  const complete = rows.every((row) => row.cells[i]);
                  return (
                    <td key={r.id} className="border-t border-borde dark:border-noche-borde bg-[#F7F1EA] dark:bg-superficie px-3 py-3 text-center">
                      <span className="font-titulo text-sm font-extrabold tabular-nums">{formatPrice(total)}</span>
                      <span className={`block text-[11px] ${complete ? "text-texto-suave dark:text-noche-suave" : "text-naranja-texto dark:text-naranja-claro"}`}>{complete ? "completo" : "parcial"}</span>
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
