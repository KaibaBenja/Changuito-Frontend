"use server";

import { refresh } from "next/cache";
import { errorMessage } from "@/lib/action-error";
import { apiFetch, getToken } from "@/lib/api";
import { readDrafts, writeDrafts } from "@/lib/borradores";
import { isAdminToken } from "@/lib/role";

// Cambios de precio del Admin. Los permisos reales los controla el backend.

export type PriceResult = { ok: boolean; message?: string };

const NOT_ALLOWED: PriceResult = { ok: false, message: "No tenés permiso para hacer esto." };
const isAdmin = async () => isAdminToken(await getToken());

type PriceDto = { quantity: string };
type ReportDto = { priceId: string; newValue: number; description?: string | null };

async function publish(priceId: string, value: number) {
  const price = await apiFetch<PriceDto>(`/api/prices/${priceId}`);
  await apiFetch(`/api/prices/${priceId}`, {
    method: "PUT",
    json: { value, source: "Carga manual", quantity: price.quantity },
  });
}

/** Acepta (publica el precio sugerido) o rechaza un reporte. */
export async function resolveReport(reportId: string, approve: boolean): Promise<PriceResult> {
  if (!(await isAdmin())) return NOT_ALLOWED;
  try {
    const report = await apiFetch<ReportDto>(`/api/reports/${reportId}`);
    // Primero el precio: si falla, el reporte sigue pendiente y se puede reintentar
    if (approve) await publish(report.priceId, report.newValue);
    await apiFetch(`/api/reports/${reportId}`, {
      method: "PUT",
      json: { status: approve ? 1 : 2, description: report.description ?? null },
    });
    refresh();
    return { ok: true };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

/** value = null quita el borrador. */
export async function saveDraft(priceId: string, value: number | null): Promise<PriceResult> {
  if (!(await isAdmin())) return NOT_ALLOWED;
  if (value !== null && (!Number.isFinite(value) || value <= 0)) return { ok: false, message: "Ingresá un precio mayor a 0." };

  const drafts = await readDrafts();
  if (value === null) delete drafts[priceId];
  else drafts[priceId] = value;
  return (await writeDrafts(drafts))
    ? { ok: true }
    : { ok: false, message: "Hay demasiados borradores: publicá la tanda antes de cargar más." };
}

export async function publishBatch(): Promise<PriceResult> {
  if (!(await isAdmin())) return NOT_ALLOWED;

  const drafts = await readDrafts();
  if (Object.keys(drafts).length === 0) return { ok: false, message: "No hay borradores para publicar." };

  let failure: string | undefined;
  for (const [priceId, value] of Object.entries(drafts)) {
    try {
      await publish(priceId, value);
      delete drafts[priceId];
    } catch (error) {
      failure = errorMessage(error);
    }
  }
  // Los que fallaron quedan como borrador para reintentar
  await writeDrafts(drafts);
  refresh();
  return failure ? { ok: false, message: `Algunos precios no se publicaron: ${failure}` } : { ok: true };
}
