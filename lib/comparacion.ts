// Comparación de precios de una lista entre comercios.
// Son funciones puras: se pueden usar en el servidor o en el cliente.
// Si más adelante el backend calcula la comparación, estas funciones se reemplazan por el endpoint.

import type { Price, Product } from "./catalogo";
import type { Retail } from "./comercios";
import type { ShoppingListItem } from "./listas";

export type RetailComparison = {
  retail: Retail;
  /** Suma de precio × cantidad de los productos que tienen precio en este comercio. */
  total: number;
  availableCount: number;
  totalCount: number;
  missing: Product[];
  /** Fecha del precio más reciente usado en la suma. */
  updatedAt: string | null;
  savingsVsMax: number;
  savingsPercent: number;
  cheapest: boolean;
  /** Solo compiten los comercios con la mayor cantidad de productos con precio. */
  comparable: boolean;
};

export type ComparisonLine = {
  product: Product;
  amount: number;
  price: Price | null;
  subtotal: number | null;
};

const key = (productId: string, retailId: string) => `${productId}|${retailId}`;

export function priceIndex(prices: Price[]) {
  return new Map(prices.map((p) => [key(p.productId, p.retailId), p]));
}

/**
 * Total de la lista en cada comercio, ordenado de más barato a más caro.
 * Un comercio con 10 de 14 precios no puede ser "el más económico" frente a otro
 * que tiene la canasta completa: solo compiten los que tienen la mayor cobertura.
 */
export function compareRetails(
  items: ShoppingListItem[],
  retails: Retail[],
  prices: Price[],
  products: Product[],
): RetailComparison[] {
  const index = priceIndex(prices);
  const productById = new Map(products.map((p) => [p.id, p]));

  const rows = retails.map((retail) => {
    let total = 0;
    let availableCount = 0;
    let updatedAt: string | null = null;
    const missing: Product[] = [];
    for (const item of items) {
      const price = index.get(key(item.productId, retail.id));
      if (price) {
        total += price.value * item.amount;
        availableCount++;
        if (!updatedAt || price.lastModifiedAt > updatedAt) updatedAt = price.lastModifiedAt;
      } else {
        const product = productById.get(item.productId);
        if (product) missing.push(product);
      }
    }
    return { retail, total, availableCount, totalCount: items.length, missing, updatedAt };
  });

  const maxCoverage = Math.max(0, ...rows.map((r) => r.availableCount));
  const comparableTotals = rows.filter((r) => maxCoverage > 0 && r.availableCount === maxCoverage).map((r) => r.total);
  const maxTotal = comparableTotals.length ? Math.max(...comparableTotals) : 0;
  const minTotal = comparableTotals.length ? Math.min(...comparableTotals) : 0;

  return rows
    .map((row) => {
      const comparable = maxCoverage > 0 && row.availableCount === maxCoverage;
      return {
        ...row,
        comparable,
        savingsVsMax: comparable ? maxTotal - row.total : 0,
        savingsPercent: comparable && maxTotal ? ((maxTotal - row.total) / maxTotal) * 100 : 0,
        cheapest: comparable && row.total === minTotal,
      };
    })
    .sort((a, b) => {
      if (a.availableCount === 0 || b.availableCount === 0) return b.availableCount - a.availableCount;
      if (a.comparable !== b.comparable) return a.comparable ? -1 : 1;
      if (a.availableCount !== b.availableCount) return b.availableCount - a.availableCount;
      return a.total - b.total;
    });
}

/** Detalle producto por producto de la lista en un comercio. */
export function linesForRetail(
  items: ShoppingListItem[],
  retailId: string,
  prices: Price[],
  products: Product[],
): ComparisonLine[] {
  const index = priceIndex(prices);
  const productById = new Map(products.map((p) => [p.id, p]));
  return items.flatMap((item) => {
    const product = productById.get(item.productId);
    if (!product) return [];
    const price = index.get(key(item.productId, retailId)) ?? null;
    return [{ product, amount: item.amount, price, subtotal: price ? price.value * item.amount : null }];
  });
}

/** Precio de un producto en un comercio (o null). */
export function findPrice(index: Map<string, Price>, productId: string, retailId: string) {
  return index.get(key(productId, retailId)) ?? null;
}
