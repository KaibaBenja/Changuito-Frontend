import "server-only";
import { cookies } from "next/headers";
import { getSamplePrices, type Price } from "@/lib/catalogo";
import { getProducts } from "@/lib/productos";
import { getRetails } from "@/lib/sucursales";

// Precios publicados. Mientras no esté conectado el backend, los cambios que aprueba
// el Admin se guardan en una cookie de este navegador sobre los precios de ejemplo.
// Con el backend, getPrices() pasa a ser apiFetch<Price[]>("/prices").

export const PRICE_CHANGES_COOKIE = "changuito_precios";

/** Precios cargados por el Admin que todavía no se publicaron. */
export const PRICE_DRAFTS_COOKIE = "changuito_borradores";
export type PriceDraft = { id: string; value: number };

/** priceId → [valor nuevo, fecha del cambio] */
export type PriceChanges = Record<string, [number, string]>;

export async function getPriceChanges(): Promise<PriceChanges> {
  const raw = (await cookies()).get(PRICE_CHANGES_COOKIE)?.value;
  if (!raw) return {};
  try {
    return JSON.parse(raw) as PriceChanges;
  } catch {
    return {};
  }
}

export async function getPrices(): Promise<Price[]> {
  const [changes, products, retails] = await Promise.all([getPriceChanges(), getProducts(), getRetails()]);
  const productIds = new Set(products.map((p) => p.id));
  const retailIds = new Set(retails.map((r) => r.id));
  // Los precios de productos o comercios dados de baja no se muestran
  const published = getSamplePrices().filter((p) => productIds.has(p.productId) && retailIds.has(p.retailId));
  return published.map((price) => {
    const change = changes[price.id];
    return change ? { ...price, value: change[0], lastModifiedAt: change[1], source: "Carga manual" } : price;
  });
}
