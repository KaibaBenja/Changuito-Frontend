"use server";

import { cookies } from "next/headers";
import { getToken } from "@/lib/api";
import { getSamplePrices } from "@/lib/catalogo";
import { getPriceChanges, PRICE_CHANGES_COOKIE } from "@/lib/precios";
import { isAdminToken } from "@/lib/role";

/**
 * Publica el precio de una sugerencia aceptada.
 * Con el backend: PUT /prices/{id} con { value, source, quantity }, que solo permite al Admin.
 */
export async function publishPrice(priceId: string, value: number): Promise<{ ok: boolean }> {
  if (!isAdminToken(await getToken())) return { ok: false };
  if (!Number.isFinite(value) || value <= 0) return { ok: false };
  if (!getSamplePrices().some((p) => p.id === priceId)) return { ok: false };

  const changes = { ...(await getPriceChanges()), [priceId]: [value, new Date().toISOString()] };
  (await cookies()).set(PRICE_CHANGES_COOKIE, JSON.stringify(changes), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return { ok: true };
}
