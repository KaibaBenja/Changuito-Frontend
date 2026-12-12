import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ApiError, apiFetch, getToken } from "./api";
import type { Category, CustomCategory, Price, Product } from "./catalogo";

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

/**
 * Búsqueda paginada de productos sobre el caché del servidor (soporta decenas de miles
 * de productos de SEPA sin enviar todo el catálogo al navegador).
 */
export async function searchProducts(options: {
  q?: string;
  categoryId?: string | null;
  limit?: number;
  offset?: number;
} = {}): Promise<{ items: Product[]; total: number }> {
  const cache = await loadProductsCache();
  const tokens = normalizeText(options.q ?? "").split(/\s+/).filter(Boolean);
  const categoryId = options.categoryId?.trim() || null;
  const limit = Math.min(Math.max(options.limit ?? 40, 1), 100);
  const offset = Math.max(options.offset ?? 0, 0);

  const items: Product[] = [];
  let total = 0;

  for (let i = 0; i < cache.indexed.length; i++) {
    const entry = cache.indexed[i];
    if (categoryId && entry.product.categoryId !== categoryId) continue;
    if (tokens.length > 0 && !tokens.every((token) => entry.searchText.includes(token))) continue;

    if (total >= offset && items.length < limit) {
      items.push(entry.product);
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
