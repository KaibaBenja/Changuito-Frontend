"use client";

import Link from "next/link";
import type { ReportTarget } from "@/components/comparar/ReportPriceModal";
import { FlagIcon, InfoIcon, StoreIcon } from "@/components/ui/Icons";
import { ProductThumb } from "@/components/ui/ProductThumb";
import type { Price, Product } from "@/lib/catalogo";
import type { Retail } from "@/lib/comercios";
import { findPrice, priceIndex } from "@/lib/comparacion";
import { formatPrice } from "@/lib/format";
import type { ShoppingListItem } from "@/lib/listas";

type PriceMatrixProps = {
  items: ShoppingListItem[];
  retails: Retail[];
  prices: Price[];
  products: Product[];
  onReport: (target: ReportTarget) => void;
};

/**
 * Comparación producto por producto. En desktop es la tabla producto × comercio; en mobile,
 * donde la tabla obliga a deslizar hacia el costado, se muestran tarjetas verticales.
 */
export function PriceMatrix(props: PriceMatrixProps) {
  return (
    <>
      <div className="md:hidden"><PriceCards {...props} /></div>
      <div className="hidden md:block"><PriceTable {...props} /></div>
    </>
  );
}

/** Desktop: tabla producto × comercio con scroll. El precio más bajo de cada fila va en verde. */
function PriceTable({ items, retails, prices, products, onReport }: PriceMatrixProps) {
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

/**
 * Mobile: comparación producto por producto en tarjetas verticales: primero el total de la lista
 * en cada comercio y después una tarjeta por producto con sus precios de menor a mayor.
 */
function PriceCards({ items, retails, prices, products, onReport }: PriceMatrixProps) {
  const index = priceIndex(prices);
  const canReport = prices.some((p) => Boolean(p.id));
  const productById = new Map(products.map((p) => [p.id, p]));
  const rows = items.flatMap((item) => {
    const product = productById.get(item.productId);
    if (!product) return [];
    const offers = retails.map((retail) => ({ retail, price: findPrice(index, product.id, retail.id) }));
    return [{ item, product, offers }];
  });

  return (
    <div className="flex flex-col gap-3">
      {canReport && (
        <p className="flex items-center gap-1.5 text-xs text-texto-suave dark:text-noche-suave">
          <InfoIcon size={14} /> Tocá la bandera de un precio para reportarlo.
        </p>
      )}
      <div className="flex flex-col gap-4">
        <ListTotals rows={rows} retails={retails} />
        {rows.map(({ item, product, offers }) => (
          <ProductCard key={product.id} item={item} product={product} offers={offers} onReport={onReport} />
        ))}
      </div>
    </div>
  );
}

type Offer = { retail: Retail; price: Price | null };
type Row = { item: ShoppingListItem; product: Product; offers: Offer[] };

const card = "overflow-hidden rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie";
const cardHeader = "border-b border-borde dark:border-noche-borde bg-[#F7F1EA] dark:bg-elevado/40 px-4 py-3";
const rowBase = "flex items-center gap-3 border-b border-borde/70 dark:border-noche-borde/70 px-4 py-3 last:border-b-0";
const rank = "w-5 shrink-0 text-center text-sm font-semibold tabular-nums";

/** Total de la lista en cada comercio, con cuántos productos le faltan. */
function ListTotals({ rows, retails }: { rows: Row[]; retails: Retail[] }) {
  const totals = retails.map((retail, i) => {
    let total = 0;
    let missing = 0;
    for (const row of rows) {
      const price = row.offers[i].price;
      if (price) total += price.value * row.item.amount;
      else missing++;
    }
    return { retail, total, missing };
  });

  // El que conviene: el más barato entre los que tienen más productos con precio
  const minMissing = Math.min(...totals.map((t) => t.missing));
  const best = totals
    .filter((t) => t.missing === minMissing)
    .reduce<(typeof totals)[number] | null>((acc, t) => (!acc || t.total < acc.total ? t : acc), null);

  return (
    <section aria-labelledby="totales-por-super" className={card}>
      <h3 id="totales-por-super" className={`${cardHeader} text-[11px] font-semibold uppercase tracking-wide text-texto-suave dark:text-noche-suave`}>
        Tu lista en cada súper
      </h3>
      <ol>
        {totals.map((t, i) => {
          const isBest = best?.retail.id === t.retail.id;
          const diff = best ? t.total - best.total : 0;
          return (
            <li key={t.retail.id} className={`${rowBase} ${isBest ? "bg-verde/10 dark:bg-menta/10" : ""}`}>
              <span className={`${rank} ${isBest ? "text-verde dark:text-menta" : "text-texto-suave dark:text-noche-suave"}`}>{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-[15px] font-bold leading-snug">{t.retail.name}</p>
                <p className={`truncate text-xs ${t.missing ? "text-naranja-texto dark:text-naranja-claro" : "text-texto-suave dark:text-noche-suave"}`}>
                  {t.missing === 0 ? "lista completa" : `${t.missing === 1 ? "falta 1" : `faltan ${t.missing}`} · estimado`}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-titulo text-[15px] font-extrabold tabular-nums">{formatPrice(t.total)}</p>
                <p className={`text-xs tabular-nums ${isBest ? "font-semibold text-verde dark:text-menta" : "text-texto-suave dark:text-noche-suave"}`}>
                  {isBest ? "el que conviene" : `${diff < 0 ? "−" : "+"}${formatPrice(Math.abs(diff))}`}
                </p>
              </div>
              <Link href={`/comercios/${t.retail.id}`} aria-label={`Ver ${t.retail.name}`}
                className="grid size-9 shrink-0 place-items-center rounded-full text-texto-suave dark:text-noche-suave hover:bg-crema dark:hover:bg-elevado hover:text-verde dark:hover:text-menta">
                <StoreIcon size={17} />
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Precios de un producto en cada comercio, del más barato al más caro; sin precio al final. */
function ProductCard({ item, product, offers, onReport }: Row & { onReport: (target: ReportTarget) => void }) {
  const priced = offers
    .filter((o): o is { retail: Retail; price: Price } => o.price !== null)
    .sort((a, b) => a.price.value - b.price.value);
  const unpriced = offers.filter((o) => o.price === null);
  const min = priced[0]?.price.value ?? null;

  return (
    <section aria-label={product.name} className={card}>
      <div className={`${cardHeader} flex items-center gap-2.5`}>
        <ProductThumb product={product} size="sm" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[13px] font-semibold">{product.name}</h3>
          <p className="truncate text-[11px] text-texto-suave dark:text-noche-suave">
            {product.brand} · x{item.amount}
            {min !== null && <span className="text-verde dark:text-menta"> · desde {formatPrice(min)}</span>}
          </p>
        </div>
      </div>
      <ol>
        {priced.map(({ retail, price }, i) => {
          const cheapest = price.value === min;
          return (
            <li key={retail.id} className={`${rowBase} ${cheapest ? "bg-verde/10 dark:bg-menta/10" : ""}`}>
              <span className={`${rank} ${cheapest ? "text-verde dark:text-menta" : "text-texto-suave dark:text-noche-suave"}`}>{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-[15px] font-bold leading-snug">{retail.name}</p>
                <p className="truncate text-xs text-texto-suave dark:text-noche-suave">
                  {item.amount > 1 ? `x${item.amount} = ${formatPrice(price.value * item.amount)}` : retail.zone}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-titulo text-[15px] font-extrabold tabular-nums">{formatPrice(price.value)}</p>
                <p className={`text-xs tabular-nums ${cheapest ? "font-semibold text-verde dark:text-menta" : "text-texto-suave dark:text-noche-suave"}`}>
                  {cheapest ? "el más barato" : `+${formatPrice(price.value - (min ?? price.value))}`}
                </p>
              </div>
              {price.id ? (
                <button type="button" onClick={() => onReport({ product, retail, price })}
                  aria-label={`Reportar el precio de ${product.name} en ${retail.name} (${formatPrice(price.value)})`}
                  className="grid size-9 shrink-0 place-items-center rounded-full text-texto-suave dark:text-noche-suave hover:bg-crema dark:hover:bg-elevado hover:text-naranja-texto dark:hover:text-naranja-claro">
                  <FlagIcon size={15} />
                </button>
              ) : (
                <span className="size-9 shrink-0" aria-hidden="true" />
              )}
            </li>
          );
        })}
        {unpriced.map(({ retail }) => (
          <li key={retail.id} className={`${rowBase} opacity-70`}>
            <span className={`${rank} text-texto-suave dark:text-noche-suave`}>–</span>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-[15px] font-bold leading-snug">{retail.name}</p>
              <p className="truncate text-xs italic text-naranja-texto dark:text-naranja-claro">sin precio publicado</p>
            </div>
            <span className="size-9 shrink-0" aria-hidden="true" />
          </li>
        ))}
      </ol>
    </section>
  );
}
