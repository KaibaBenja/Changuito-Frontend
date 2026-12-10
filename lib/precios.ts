import "server-only";
import { cookies } from "next/headers";
import { getSamplePrices, type Price } from "@/lib/catalogo";

// Precios publicados. Mientras no esté conectado el backend, los cambios que aprueba
// el Admin se guardan en una cookie de este navegador sobre los precios de ejemplo.
// Con el backend, getPrices() pasa a ser apiFetch<Price[]>("/prices").

export const PRICE_CHANGES_COOKIE = "changuito_precios";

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
  const changes = await getPriceChanges();
  return getSamplePrices().map((price) => {
    const change = changes[price.id];
    return change ? { ...price, value: change[0], lastModifiedAt: change[1], source: "Carga manual" } : price;
  });
}
