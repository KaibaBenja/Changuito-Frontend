import "server-only";
import { redirect } from "next/navigation";
import { ApiError, apiFetch, getToken, getUserId } from "./api";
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
  userId: string;
};

type ProductCustomCategoryDto = {
  id: string;
  customCategoryId: string;
  productId: string;
};

function handleAuthError(error: unknown): never {
  if (error instanceof ApiError && error.status === 401) {
    redirect("/salir");
  }
  throw error;
}

export async function getCategories(): Promise<Category[]> {
  if (!(await getToken())) redirect("/login");
  try {
    const dtos = await apiFetch<CategoryDto[]>("/api/categories");
    return dtos.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description ?? undefined,
    }));
  } catch (error) {
    handleAuthError(error);
  }
}

export async function getProducts(): Promise<Product[]> {
  if (!(await getToken())) redirect("/login");
  try {
    const dtos = await apiFetch<ProductDto[]>("/api/products");
    return dtos.map((p) => ({
      id: p.id,
      name: p.name,
      brand: p.brand,
      description: p.description ?? undefined,
      unitOfMeasurement: p.unitOfMeasurement,
      image: p.image ?? "",
      categoryId: p.categoryId,
      categoryName: p.categoryName ?? undefined,
    }));
  } catch (error) {
    handleAuthError(error);
  }
}

/**
 * Obtiene los precios activos (GET /api/prices) y se queda con el más reciente
 * por cada par (productId, retailId), ya que el backend guarda historial de precios.
 */
export async function getPrices(): Promise<Price[]> {
  const latest = new Map<string, Price>();
  for (const price of await getAllPrices()) {
    const key = `${price.productId}|${price.retailId}`;
    const prev = latest.get(key);
    if (!prev || price.lastModifiedAt > prev.lastModifiedAt) latest.set(key, price);
  }
  return Array.from(latest.values());
}

/** Todos los precios, incluidos los anteriores: los reportes pueden apuntar a uno de ellos. */
export async function getAllPrices(): Promise<Price[]> {
  if (!(await getToken())) redirect("/login");
  try {
    const dtos = await apiFetch<PriceDto[]>("/api/prices");
    return dtos.map((dto) => ({
      id: dto.id,
      productId: dto.productId,
      retailId: dto.retailId,
      value: Number(dto.value),
      source: dto.source,
      quantity: dto.quantity,
      lastModifiedAt: dto.lastModifiedAt ?? dto.createdAt,
    }));
  } catch (error) {
    handleAuthError(error);
  }
}

/** Categorías personalizadas del usuario con sus vínculos de productos. */
export async function getCustomCategories(): Promise<CustomCategory[]> {
  if (!(await getToken())) redirect("/login");
  try {
    // Al Admin la API le manda las de todos: acá se usan solo las propias
    const userId = await getUserId();
    const categories = (await apiFetch<CustomCategoryDto[]>("/api/customcategories")).filter((c) => c.userId === userId);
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
