"use server";

import { refresh } from "next/cache";
import { errorMessage } from "@/lib/action-error";
import { apiFetch, getToken } from "@/lib/api";
import { isAdminToken } from "@/lib/role";
import { productSchema, retailSchema, type ProductInput, type RetailInput } from "@/lib/schemas";

// Alta, edición y baja de productos y comercios (solo Admin).

export type SaveResult = { ok: boolean; message?: string; errors?: Record<string, string> };

const NOT_ALLOWED: SaveResult = { ok: false, message: "No tenés permiso para hacer esto." };
const isAdmin = async () => isAdminToken(await getToken());

/** Primer mensaje de cada campo que no pasó la validación. */
const fieldErrors = (issues: { path: PropertyKey[]; message: string }[]) =>
  Object.fromEntries(issues.map((issue) => [String(issue.path[0]), issue.message]).reverse());

async function run(action: () => Promise<string | undefined>): Promise<SaveResult> {
  if (!(await isAdmin())) return NOT_ALLOWED;
  try {
    const warning = await action();
    refresh();
    return { ok: true, message: warning };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export async function saveProduct(input: ProductInput): Promise<SaveResult> {
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error.issues) };
  const { id, description, ...data } = parsed.data;

  return run(async () => {
    await apiFetch(id ? `/api/products/${id}` : "/api/products", {
      method: id ? "PUT" : "POST",
      json: { ...data, description: description || null },
    });
    return undefined;
  });
}

export async function deleteProduct(id: string): Promise<SaveResult> {
  return run(async () => {
    await apiFetch(`/api/products/${id}`, { method: "DELETE" });
    return undefined;
  });
}

type AddressDto = { id: string; retailId: string };
type ScheduleDto = { id: string; day: number; retailId: string };

/** La API guarda el comercio, su dirección y cada día de horario por separado. */
async function saveAddressAndHours(retailId: string, input: RetailInput) {
  const { streetName, number, latitude, longitude, hours } = input;
  const [addresses, schedules] = await Promise.all([
    apiFetch<AddressDto[]>("/api/addresses"),
    apiFetch<ScheduleDto[]>("/api/schedules"),
  ]);

  const address = addresses.find((a) => a.retailId === retailId);
  const body = { streetName, retailNumberStreet: Number(number), latitude, longitude };
  await apiFetch(address ? `/api/addresses/${address.id}` : "/api/addresses", {
    method: address ? "PUT" : "POST",
    json: address ? body : { ...body, retailId },
  });

  for (const [day, { opening, closing }] of hours.entries()) {
    const current = schedules.find((s) => s.retailId === retailId && s.day === day);
    if (!opening) {
      if (current) await apiFetch(`/api/schedules/${current.id}`, { method: "DELETE" });
      continue;
    }
    const range = { day, opening: `${opening}:00`.slice(0, 8), closing: `${closing}:00`.slice(0, 8) };
    await apiFetch(current ? `/api/schedules/${current.id}` : "/api/schedules", {
      method: current ? "PUT" : "POST",
      json: current ? range : { ...range, retailId },
    });
  }
}

export async function saveRetail(input: RetailInput): Promise<SaveResult> {
  const parsed = retailSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error.issues) };
  const { id, name, zone, url, dataSource } = parsed.data;

  return run(async () => {
    const retail = await apiFetch<{ id: string }>(id ? `/api/retails/${id}` : "/api/retails", {
      method: id ? "PUT" : "POST",
      json: { name, zone, dataSource: dataSource || null, url: url || null },
    });
    try {
      await saveAddressAndHours(retail?.id ?? id!, parsed.data);
    } catch (error) {
      // El comercio ya quedó guardado: se avisa para completarlo editándolo, sin duplicarlo
      return `Se guardó ${name}, pero faltó la dirección o algún horario: ${errorMessage(error)}`;
    }
    return undefined;
  });
}

export async function deleteRetail(id: string): Promise<SaveResult> {
  return run(async () => {
    await apiFetch(`/api/retails/${id}`, { method: "DELETE" });
    return undefined;
  });
}
