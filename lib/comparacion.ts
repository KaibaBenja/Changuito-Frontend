// Comparación de precios de una lista entre comercios.
// Soporta tanto el resultado calculado por el backend (GET /api/shoppinglists/{id}/comparison
// y POST /api/comparisons) como helpers puros compartidos entre servidor y cliente.

import type { Price, Product } from "./catalogo";
import { distanceKm, hasValidCoords, retailCoords, type Retail } from "./comercios";
import type { ShoppingListItem } from "./listas";

export const DEFAULT_RADIUS_KM = 10;
export const RADIUS_OPTIONS: readonly (number | null)[] = [5, 10, 25, null];

export type BackendComparisonItem = {
  productId: string;
  productName: string;
  brand?: string | null;
  amount: number;
  unitPrice: number;
  presentation: string;
  subtotal: number;
  priceDate: string;
  priceId?: string | null;
};

export type BackendComparisonMissing = {
  productId: string;
  productName: string;
};

export type BackendRetailComparison = {
  retailId: string;
  retailName: string;
  chain?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  address?: string | null;
  foundProducts: number;
  totalProducts: number;
  coveragePercent: number;
  isComplete: boolean;
  total: number;
  items: BackendComparisonItem[];
  missing: BackendComparisonMissing[];
};

export type BackendComparisonResult = {
  totalProducts: number;
  bestCompleteRetailId?: string | null;
  cheapestRetailId?: string | null;
  bestCoverageRetailId?: string | null;
  warnings: string[];
  missingEverywhere: BackendComparisonMissing[];
  retails: BackendRetailComparison[];
};

export type RetailComparison = {
  retail: Retail;
  /** Distancia en km desde el punto de referencia (ubicación del usuario o centro de Corrientes). */
  distanceKm?: number | null;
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

/** Convierte la respuesta de GET /api/shoppinglists/{id}/comparison al modelo de la UI. */
export function fromBackendComparison(
  result: BackendComparisonResult | null,
  retails: Retail[] = [],
  products: Product[] = [],
): {
  comparisons: RetailComparison[];
  prices: Price[];
  warnings: string[];
  missingEverywhere: BackendComparisonMissing[];
} {
  if (!result) {
    return { comparisons: [], prices: [], warnings: [], missingEverywhere: [] };
  }

  const retailById = new Map(retails.map((r) => [r.id, r]));
  const productById = new Map(products.map((p) => [p.id, p]));
  const prices: Price[] = [];

  const rows = result.retails.map((dto) => {
    const existingRetail = retailById.get(dto.retailId);
    const retail: Retail = existingRetail ?? {
      id: dto.retailId,
      name: dto.retailName,
      chain: dto.chain ?? undefined,
      zone: "",
      address: {
        latitude: dto.latitude != null ? String(dto.latitude) : "",
        longitude: dto.longitude != null ? String(dto.longitude) : "",
        streetName: dto.address ?? "",
        retailNumberStreet: 0,
      },
      schedules: [],
      averageScore: 0,
      reviewsCount: 0,
    };

    let updatedAt: string | null = null;
    for (const item of dto.items) {
      if (!updatedAt || item.priceDate > updatedAt) updatedAt = item.priceDate;
      prices.push({
        id: item.priceId ?? "",
        productId: item.productId,
        retailId: dto.retailId,
        value: Number(item.unitPrice),
        source: retail.dataSource ?? "SEPA",
        quantity: item.presentation,
        lastModifiedAt: item.priceDate,
      });
    }

    const missing: Product[] = dto.missing.map((m) =>
      productById.get(m.productId) ?? {
        id: m.productId,
        name: m.productName,
        brand: "",
        unitOfMeasurement: "",
        image: "",
        categoryId: "",
      },
    );

    return {
      retail,
      total: Number(dto.total),
      availableCount: dto.foundProducts,
      totalCount: dto.totalProducts,
      missing,
      updatedAt,
    };
  });

  const maxCoverage = Math.max(0, ...rows.map((r) => r.availableCount));
  const comparableTotals = rows
    .filter((r) => maxCoverage > 0 && r.availableCount === maxCoverage)
    .map((r) => r.total);
  const maxTotal = comparableTotals.length ? Math.max(...comparableTotals) : 0;
  const minTotal = comparableTotals.length ? Math.min(...comparableTotals) : 0;

  const winnerId = result.bestCompleteRetailId ?? result.bestCoverageRetailId ?? null;

  const comparisons: RetailComparison[] = rows.map((row) => {
    const comparable = maxCoverage > 0 && row.availableCount === maxCoverage;
    const isCheapest = winnerId
      ? row.retail.id === winnerId
      : comparable && row.total === minTotal;

    return {
      ...row,
      comparable,
      savingsVsMax: comparable ? Math.max(0, maxTotal - row.total) : 0,
      savingsPercent: comparable && maxTotal > 0 ? (Math.max(0, maxTotal - row.total) / maxTotal) * 100 : 0,
      cheapest: isCheapest,
    };
  });

  return {
    comparisons,
    prices,
    warnings: result.warnings ?? [],
    missingEverywhere: result.missingEverywhere ?? [],
  };
}

/**
 * Filtra los comercios comparados por distancia (en km) desde `origin` y recalcula
 * el ranking (comparable, cheapest y ahorro) solo entre los comercios dentro del radio.
 */
export function filterComparisonsByRadius(
  comparisons: RetailComparison[],
  origin: { lat: number; lng: number },
  maxKm: number | null,
): { comparisons: RetailComparison[]; hiddenCount: number } {
  const withDistance = comparisons.map((c) => ({
    ...c,
    distanceKm: hasValidCoords(c.retail) ? distanceKm(origin, retailCoords(c.retail)) : null,
  }));

  const filtered = maxKm === null
    ? withDistance
    : withDistance.filter((c) => c.distanceKm !== null && c.distanceKm <= maxKm);

  const maxCoverage = Math.max(0, ...filtered.map((r) => r.availableCount));
  const comparableTotals = filtered
    .filter((r) => maxCoverage > 0 && r.availableCount === maxCoverage)
    .map((r) => r.total);
  const maxTotal = comparableTotals.length ? Math.max(...comparableTotals) : 0;
  const minTotal = comparableTotals.length ? Math.min(...comparableTotals) : 0;

  const reranked = filtered
    .map((row) => {
      const comparable = maxCoverage > 0 && row.availableCount === maxCoverage;
      return {
        ...row,
        comparable,
        savingsVsMax: comparable ? Math.max(0, maxTotal - row.total) : 0,
        savingsPercent: comparable && maxTotal > 0 ? (Math.max(0, maxTotal - row.total) / maxTotal) * 100 : 0,
        cheapest: comparable && row.total === minTotal,
      };
    })
    .sort((a, b) => {
      if (a.availableCount === 0 || b.availableCount === 0) return b.availableCount - a.availableCount;
      if (a.comparable !== b.comparable) return a.comparable ? -1 : 1;
      if (a.availableCount !== b.availableCount) return b.availableCount - a.availableCount;
      if (a.total !== b.total) return a.total - b.total;
      return (a.distanceKm ?? Number.POSITIVE_INFINITY) - (b.distanceKm ?? Number.POSITIVE_INFINITY);
    });

  return {
    comparisons: reranked,
    hiddenCount: withDistance.length - filtered.length,
  };
}

/**
 * Total de la lista en cada comercio, ordenado de más barato a más caro.
 * Se conserva como fallback puro si se compara sin respuesta del backend.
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
