import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ApiError, apiFetch, getToken } from "./api";
import type { Category, CustomCategory, Price, Product } from "./catalogo";
import { CORRIENTES_CENTER, distanceKm, hasValidCoords, retailCoords } from "./comercios";
import { getRetails } from "./comercios.server";
import { DEFAULT_RADIUS_KM } from "./comparacion";

type CategoryDto = {
  id: string;
  name: string;
  description?: string | null;
};

type ProductDto = {
  id: string;
  name: string;
  brand: string;
  description?: string | null;
  unitOfMeasurement: string;
  image?: string | null;
  categoryId: string;
  categoryName?: string | null;
};

type PriceDto = {
  id: string;
  productId: string;
  retailId: string;
  value: number;
  source: string;
  quantity: string;
  createdAt: string;
  lastModifiedAt?: string | null;
};

type CustomCategoryDto = {
  id: string;
  name: string;
};

type ProductCustomCategoryDto = {
  id: string;
  customCategoryId: string;
  productId: string;
};

type IndexedProduct = {
  product: Product;
  searchText: string;
};

type ProductsCache = {
  expiresAt: number;
  indexed: IndexedProduct[];
  byId: Map<string, Product>;
};

const PRODUCTS_CACHE_TTL_MS = 5 * 60 * 1000;

let productsCache: ProductsCache | null = null;
let productsInFlight: Promise<ProductsCache> | null = null;

function normalizeText(value: string): string {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

async function loadProductsCache(): Promise<ProductsCache> {
  await connection();
  if (productsCache && Date.now() < productsCache.expiresAt) {
    return productsCache;
  }
  if (productsInFlight) return productsInFlight;

  productsInFlight = (async () => {
    const dtos = await apiFetch<ProductDto[]>("/api/products", { auth: false });
    const indexed: IndexedProduct[] = new Array(dtos.length);
    const byId = new Map<string, Product>();

    for (let i = 0; i < dtos.length; i++) {
      const p = dtos[i];
      const product: Product = {
        id: p.id,
        name: p.name,
        brand: p.brand,
        description: p.description ?? undefined,
        unitOfMeasurement: p.unitOfMeasurement,
        image: p.image ?? "",
        categoryId: p.categoryId,
        categoryName: p.categoryName ?? undefined,
      };
      indexed[i] = {
        product,
        searchText: normalizeText(`${product.name} ${product.brand} ${product.unitOfMeasurement}`),
      };
      byId.set(product.id, product);
    }

    productsCache = {
      expiresAt: Date.now() + PRODUCTS_CACHE_TTL_MS,
      indexed,
      byId,
    };
    return productsCache;
  })();

  try {
    return await productsInFlight;
  } finally {
    productsInFlight = null;
  }
}

/** Categorías activas (GET /api/categories, público). */
export async function getCategories(): Promise<Category[]> {
  const dtos = await apiFetch<CategoryDto[]>("/api/categories", { auth: false });
  return dtos.map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description ?? undefined,
  }));
}

/** Productos activos (GET /api/products, público, con caché en servidor de 5 min). */
export async function getProducts(): Promise<Product[]> {
  const cache = await loadProductsCache();
  return cache.indexed.map((entry) => entry.product);
}

/** Cantidad total de productos activos en el catálogo. */
export async function getProductsCount(): Promise<number> {
  const cache = await loadProductsCache();
  return cache.indexed.length;
}

/** Devuelve solo los productos pedidos por ID (ideal para hidratar ítems de una lista). */
export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  if (ids.length === 0) return [];
  const cache = await loadProductsCache();
  const result: Product[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    const product = cache.byId.get(id);
    if (product) result.push(product);
  }
  return result;
}

// Precio más bajo por producto entre los comercios cercanos. GET /api/prices devuelve todos los
// precios (cientos de miles con SEPA), así que se piden una vez y se guarda solo el mínimo por producto.
const BEST_PRICES_TTL_MS = 5 * 60 * 1000;

type BestPricesCache = { expiresAt: number; byProduct: Map<string, number> };

let bestPricesCache: BestPricesCache | null = null;
let bestPricesInFlight: Promise<BestPricesCache> | null = null;

async function loadBestPrices(): Promise<Map<string, number>> {
  await connection();
  if (bestPricesCache && Date.now() < bestPricesCache.expiresAt) return bestPricesCache.byProduct;
  if (bestPricesInFlight) return (await bestPricesInFlight).byProduct;

  bestPricesInFlight = (async () => {
    const [dtos, retails] = await Promise.all([
      apiFetch<PriceDto[]>("/api/prices", { auth: false }),
      getRetails(),
    ]);

    // Mismo criterio que el comparador: comercios con coordenadas dentro del radio por defecto
    const nearby = new Set(
      retails
        .filter((r) => hasValidCoords(r) && distanceKm(CORRIENTES_CENTER, retailCoords(r)) <= DEFAULT_RADIUS_KM)
        .map((r) => r.id),
    );
    const useAll = nearby.size === 0;

    // Precio vigente por (producto, comercio) = el más reciente
    const latest = new Map<string, { productId: string; value: number; updatedAt: string }>();
    for (const dto of dtos) {
      if (!useAll && !nearby.has(dto.retailId)) continue;
      const updatedAt = dto.lastModifiedAt ?? dto.createdAt;
      const key = `${dto.productId}|${dto.retailId}`;
      const prev = latest.get(key);
      if (!prev || updatedAt > prev.updatedAt) {
        latest.set(key, { productId: dto.productId, value: Number(dto.value), updatedAt });
      }
    }

    const byProduct = new Map<string, number>();
    for (const { productId, value } of latest.values()) {
      if (!Number.isFinite(value)) continue;
      const current = byProduct.get(productId);
      if (current === undefined || value < current) byProduct.set(productId, value);
    }

    bestPricesCache = { expiresAt: Date.now() + BEST_PRICES_TTL_MS, byProduct };
    return bestPricesCache;
  })();

  try {
    return (await bestPricesInFlight).byProduct;
  } finally {
    bestPricesInFlight = null;
  }
}

/** Descarta el caché de precios más bajos (se llama cuando el panel admin cambia precios). */
export function invalidateBestPricesCache() {
  bestPricesCache = null;
}

// Catálogo ordenado por precio (más barato primero; sin precio al final). Se recalcula solo
// cuando cambia alguno de los dos cachés, no en cada búsqueda.
type SortedCatalog = {
  products: ProductsCache;
  prices: Map<string, number>;
  /** De menor a mayor precio, con los productos sin precio al final. */
  entries: IndexedProduct[];
  /** Cuántos productos (al principio de `entries`) tienen precio. */
  pricedCount: number;
};

let sortedCatalog: SortedCatalog | null = null;

function catalogSortedByPrice(products: ProductsCache, prices: Map<string, number>): SortedCatalog {
  if (sortedCatalog && sortedCatalog.products === products && sortedCatalog.prices === prices) {
    return sortedCatalog;
  }
  const entries = [...products.indexed].sort((a, b) => {
    const pa = prices.get(a.product.id);
    const pb = prices.get(b.product.id);
    if (pa === undefined) return pb === undefined ? 0 : 1;
    if (pb === undefined) return -1;
    return pa - pb;
  });
  let pricedCount = 0;
  while (pricedCount < entries.length && prices.has(entries[pricedCount].product.id)) pricedCount++;
  sortedCatalog = { products, prices, entries, pricedCount };
  return sortedCatalog;
}

export type PriceSort = "asc" | "desc";

/**
 * Búsqueda paginada de productos sobre el caché del servidor (soporta decenas de miles
 * de productos de SEPA sin enviar todo el catálogo al navegador). Los resultados vienen
 * ordenados por precio (`sort`: "asc" = más barato primero, el default; "desc" = más caro
 * primero). En ambos casos los productos sin precio van al final y cada uno trae su `bestPrice`.
 */
export async function searchProducts(options: {
  q?: string;
  categoryId?: string | null;
  limit?: number;
  offset?: number;
  sort?: PriceSort;
} = {}): Promise<{ items: Product[]; total: number }> {
  const [cache, prices] = await Promise.all([
    loadProductsCache(),
    // Si fallan los precios, seguimos mostrando el catálogo sin ordenar en vez de romper el buscador
    loadBestPrices().catch(() => null),
  ]);
  const tokens = normalizeText(options.q ?? "").split(/\s+/).filter(Boolean);
  const categoryId = options.categoryId?.trim() || null;
  const limit = Math.min(Math.max(options.limit ?? 40, 1), 100);
  const offset = Math.max(options.offset ?? 0, 0);
  const sorted = prices ? catalogSortedByPrice(cache, prices) : null;
  const catalog = sorted ? sorted.entries : cache.indexed;
  // Descendente: los que tienen precio en orden inverso y después los que no tienen precio
  const descending = sorted !== null && options.sort === "desc";
  const at = (i: number) =>
    descending && i < sorted.pricedCount ? catalog[sorted.pricedCount - 1 - i] : catalog[i];

  const items: Product[] = [];
  let total = 0;

  for (let i = 0; i < catalog.length; i++) {
    const entry = at(i);
    if (categoryId && entry.product.categoryId !== categoryId) continue;
    if (tokens.length > 0 && !tokens.every((token) => entry.searchText.includes(token))) continue;

    if (total >= offset && items.length < limit) {
      items.push(prices ? { ...entry.product, bestPrice: prices.get(entry.product.id) ?? null } : entry.product);
    }
    total++;
  }

  return { items, total };
}

/**
 * Obtiene los precios activos (GET /api/prices, público) y se queda con el más reciente
 * por cada par (productId, retailId). Para comparar listas usar getListComparison().
 */
export async function getPrices(): Promise<Price[]> {
  const dtos = await apiFetch<PriceDto[]>("/api/prices", { auth: false });
  const latest = new Map<string, Price>();

  for (const dto of dtos) {
    const updatedAt = dto.lastModifiedAt ?? dto.createdAt;
    const key = `${dto.productId}|${dto.retailId}`;
    const prev = latest.get(key);
    if (!prev || updatedAt > prev.lastModifiedAt) {
      latest.set(key, {
        id: dto.id,
        productId: dto.productId,
        retailId: dto.retailId,
        value: Number(dto.value),
        source: dto.source,
        quantity: dto.quantity,
        lastModifiedAt: updatedAt,
      });
    }
  }

  return Array.from(latest.values());
}

/** Categorías personalizadas del usuario autenticado con sus vínculos de productos. */
export async function getCustomCategories(): Promise<CustomCategory[]> {
  if (!(await getToken())) return [];
  try {
    const categories = await apiFetch<CustomCategoryDto[]>("/api/customcategories");
    const linksList = await Promise.all(
      categories.map(async (cat) => {
        try {
          return await apiFetch<ProductCustomCategoryDto[]>(`/api/productcustomcategories/by-category/${cat.id}`);
        } catch {
          return [];
        }
      }),
    );

    return categories.map((cat, i) => ({
      id: cat.id,
      name: cat.name,
      productLinks: Object.fromEntries(linksList[i].map((link) => [link.productId, link.id])),
    }));
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/salir");
    return [];
  }
}

/** Descarta el caché de productos (se llama después de crear, editar o borrar productos desde el panel admin). */
export function invalidateProductsCache() {
  productsCache = null;
}
