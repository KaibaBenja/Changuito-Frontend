"use server";

import { getToken } from "@/lib/api";
import { getSamplePrices } from "@/lib/catalogo";
import { readChanges, writeChanges } from "@/lib/demo-store";
import { getPriceChanges, PRICE_CHANGES_COOKIE, PRICE_DRAFTS_COOKIE, type PriceDraft } from "@/lib/precios";
import { isAdminToken } from "@/lib/role";

// Precios en borrador y publicación en tanda (solo Admin).
// El backend todavía no tiene endpoints para esto: queda del lado del front.

export type DraftResult = { ok: boolean; message?: string };

const NOT_ALLOWED: DraftResult = { ok: false, message: "No tenés permiso para hacer esto." };
const FULL: DraftResult = { ok: false, message: "No hay más espacio para cambios de prueba en este navegador." };

const isAdmin = async () => isAdminToken(await getToken());

/** value = null quita el borrador. */
export async function saveDraft(priceId: string, value: number | null): Promise<DraftResult> {
  if (!(await isAdmin())) return NOT_ALLOWED;
  if (!getSamplePrices().some((p) => p.id === priceId)) return { ok: false, message: "Ese precio no existe." };
  if (value !== null && (!Number.isFinite(value) || value <= 0)) return { ok: false, message: "Ingresá un precio mayor a 0." };

  const drafts = await readChanges<PriceDraft>(PRICE_DRAFTS_COOKIE);
  if (value === null) delete drafts.saved[priceId];
  else drafts.saved[priceId] = { id: priceId, value };
  return (await writeChanges(PRICE_DRAFTS_COOKIE, drafts)) ? { ok: true } : FULL;
}

export async function publishBatch(): Promise<DraftResult> {
  if (!(await isAdmin())) return NOT_ALLOWED;

  const drafts = Object.values((await readChanges<PriceDraft>(PRICE_DRAFTS_COOKIE)).saved);
  if (drafts.length === 0) return { ok: false, message: "No hay borradores para publicar." };

  const changes = { ...(await getPriceChanges()) };
  const now = new Date().toISOString();
  for (const draft of drafts) changes[draft.id] = [draft.value, now];
  if (!(await writeChanges(PRICE_CHANGES_COOKIE, changes))) return FULL;
  await writeChanges<PriceDraft>(PRICE_DRAFTS_COOKIE, { saved: {}, removed: [] });
  return { ok: true };
}
