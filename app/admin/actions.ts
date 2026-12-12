"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import type { ActionResult, FormState } from "@/lib/admin";
import { invalidatePricesCache } from "@/lib/admin.server";
import { invalidateProductsCache } from "@/lib/catalogo.server";

// ---------- Utilidades ----------

const fail = (error: string, fieldErrors: Record<string, string> = {}): FormState => ({ ok: false, error, fieldErrors });
const done = (message: string): FormState => ({ ok: true, message, fieldErrors: {} });

/** ProblemDetails de ASP.NET → errores por campo ("Name" → "name"). */
function toFormState(error: unknown): FormState {
  if (error instanceof ApiError) {
    if (error.status === 401) redirect("/salir");
    const fieldErrors: Record<string, string> = {};
    for (const [key, messages] of Object.entries(error.fieldErrors)) {
      const field = key.charAt(0).toLowerCase() + key.slice(1);
      if (messages[0]) fieldErrors[field] = messages[0];
    }
    const hasFields = Object.keys(fieldErrors).length > 0;
    return fail(hasFields ? "Revisá los campos marcados." : error.message, fieldErrors);
  }
  return fail("Ocurrió un error inesperado. Probá de nuevo.");
}

function toActionResult(error: unknown): ActionResult {
  const state = toFormState(error);
  const firstField = Object.values(state.fieldErrors)[0];
  return { ok: false, error: firstField ?? state.error ?? "Ocurrió un error inesperado." };
}

const text = (data: FormData, key: string) => String(data.get(key) ?? "").trim();

/** Convierte "-27,4692" o "-27.4692" a "-27.4692" (el backend pide punto decimal). */
const decimalText = (value: string) => value.replace(",", ".");

function required(fields: Record<string, string>, labels: Record<string, string>): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const [key, label] of Object.entries(labels)) {
    if (!fields[key]) errors[key] = `${label} es obligatorio.`;
  }
  return errors;
}

// ---------- Categorías ----------

export async function saveCategoryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = text(formData, "id");
  const body = { name: text(formData, "name"), description: text(formData, "description") || null };
  const errors = required({ name: body.name }, { name: "El nombre" });
  if (Object.keys(errors).length) return fail("Revisá los campos marcados.", errors);

  try {
    await apiFetch(id ? `/api/categories/${id}` : "/api/categories", { method: id ? "PUT" : "POST", json: body });
  } catch (error) {
    return toFormState(error);
  }
  revalidatePath("/admin/categorias");
  revalidatePath("/admin/productos");
  return done(id ? "Categoría actualizada." : "Categoría creada.");
}

export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  try {
    await apiFetch(`/api/categories/${id}`, { method: "DELETE" });
  } catch (error) {
    return toActionResult(error);
  }
  revalidatePath("/admin/categorias");
  return { ok: true, message: "Categoría dada de baja (borrado lógico)." };
}

// ---------- Productos ----------

export async function saveProductAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = text(formData, "id");
  const body = {
    name: text(formData, "name"),
    brand: text(formData, "brand"),
    unitOfMeasurement: text(formData, "unitOfMeasurement"),
    image: text(formData, "image"),
    description: text(formData, "description") || null,
    categoryId: text(formData, "categoryId"),
  };
  const errors = required(body as Record<string, string>, {
    name: "El nombre",
    brand: "La marca",
    unitOfMeasurement: "La unidad de medida",
    image: "La imagen",
    categoryId: "La categoría",
  });
  if (Object.keys(errors).length) return fail("Revisá los campos marcados.", errors);

  try {
    await apiFetch(id ? `/api/products/${id}` : "/api/products", { method: id ? "PUT" : "POST", json: body });
  } catch (error) {
    return toFormState(error);
  }
  invalidateProductsCache();
  revalidatePath("/admin/productos");
  revalidatePath("/admin/categorias");
  return done(id ? "Producto actualizado." : "Producto creado.");
}

export async function deleteProductAction(id: string): Promise<ActionResult> {
  try {
    await apiFetch(`/api/products/${id}`, { method: "DELETE" });
  } catch (error) {
    return toActionResult(error);
  }
  invalidateProductsCache();
  revalidatePath("/admin/productos");
  revalidatePath("/admin/categorias");
  return { ok: true, message: "Producto dado de baja (borrado lógico)." };
}

// ---------- Supermercados (comercio + dirección + horario) ----------

export async function saveRetailAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = text(formData, "id");
  const addressId = text(formData, "addressId");
  const retail = {
    name: text(formData, "name"),
    zone: text(formData, "zone"),
    dataSource: text(formData, "dataSource") || null,
    url: text(formData, "url"),
  };
  const address = {
    streetName: text(formData, "street"),
    retailNumberStreet: Number(text(formData, "streetNumber")),
    latitude: decimalText(text(formData, "latitude")),
    longitude: decimalText(text(formData, "longitude")),
  };
  const opening = text(formData, "opening");
  const closing = text(formData, "closing");

  const errors = required(
    { name: retail.name, zone: retail.zone, street: address.streetName, latitude: address.latitude, longitude: address.longitude },
    { name: "El nombre", zone: "La zona", street: "La calle", latitude: "La latitud", longitude: "La longitud" },
  );
  if (!Number.isInteger(address.retailNumberStreet) || address.retailNumberStreet <= 0) {
    errors.streetNumber = "La altura tiene que ser un número mayor a 0.";
  }
  if ((opening && !closing) || (!opening && closing)) {
    errors[opening ? "closing" : "opening"] = "Completá apertura y cierre, o dejá los dos vacíos.";
  } else if (opening && closing && closing <= opening) {
    errors.closing = "El cierre tiene que ser después de la apertura.";
  }
  if (Object.keys(errors).length) return fail("Revisá los campos marcados.", errors);

  // El backend pide URL como `null` cuando no hay
  const retailBody = { ...retail, URL: retail.url || null };
  delete (retailBody as { url?: string }).url;

  try {
    const saved = await apiFetch<{ id: string }>(id ? `/api/retails/${id}` : "/api/retails", {
      method: id ? "PUT" : "POST",
      json: retailBody,
    });
    const retailId = id || saved.id;

    if (addressId) {
      await apiFetch(`/api/addresses/${addressId}`, { method: "PUT", json: address });
    } else {
      await apiFetch("/api/addresses", { method: "POST", json: { ...address, retailId } });
    }

    if (opening && closing) {
      const existing = id
        ? await apiFetch<{ schedules?: { id: string; day: number | string }[] | null }>(`/api/retails/${id}`, { auth: false })
        : { schedules: [] };
      const dayOf = (d: number | string) =>
        typeof d === "number" ? d : Number.isNaN(Number(d))
          ? ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"].indexOf(d.toLowerCase())
          : Number(d);
      const byDay = new Map((existing.schedules ?? []).map((s) => [dayOf(s.day), s.id]));

      // Misma hora de apertura y cierre para los 7 días (el backend guarda un horario por día)
      await Promise.all(
        [0, 1, 2, 3, 4, 5, 6].map((day) => {
          const scheduleId = byDay.get(day);
          const times = { day, opening: `${opening}:00`, closing: `${closing}:00` };
          return scheduleId
            ? apiFetch(`/api/schedules/${scheduleId}`, { method: "PUT", json: times })
            : apiFetch("/api/schedules", { method: "POST", json: { ...times, retailId } });
        }),
      );
    }
  } catch (error) {
    return toFormState(error);
  }
  revalidatePath("/admin/supermercados");
  revalidatePath("/mapa");
  return done(id ? "Supermercado actualizado." : "Supermercado creado.");
}

export async function deleteRetailAction(id: string): Promise<ActionResult> {
  try {
    await apiFetch(`/api/retails/${id}`, { method: "DELETE" });
  } catch (error) {
    return toActionResult(error);
  }
  revalidatePath("/admin/supermercados");
  revalidatePath("/mapa");
  return { ok: true, message: "Supermercado dado de baja (borrado lógico)." };
}

// ---------- Precios ----------

export async function savePriceAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = text(formData, "id");
  const value = Number(decimalText(text(formData, "value")));
  const quantity = text(formData, "quantity");
  const source = text(formData, "source") || "Manual";
  const productId = text(formData, "productId");
  const retailId = text(formData, "retailId");

  const errors: Record<string, string> = {};
  if (!Number.isFinite(value) || value <= 0) errors.value = "Ingresá un valor mayor a 0 (con punto o coma decimal).";
  if (!quantity) errors.quantity = "La cantidad de la presentación es obligatoria.";
  if (!id && !productId) errors.productId = "Elegí un producto.";
  if (!id && !retailId) errors.retailId = "Elegí un supermercado.";
  if (Object.keys(errors).length) return fail("Revisá los campos marcados.", errors);

  try {
    if (id) {
      await apiFetch(`/api/prices/${id}`, { method: "PUT", json: { value, source, quantity } });
    } else {
      await apiFetch("/api/prices", { method: "POST", json: { value, source, quantity, productId, retailId } });
    }
  } catch (error) {
    return toFormState(error);
  }
  invalidatePricesCache();
  revalidatePath("/admin/precios");
  revalidatePath("/admin/productos");
  return done(id ? "Precio actualizado." : "Precio cargado.");
}

export async function deletePriceAction(id: string): Promise<ActionResult> {
  try {
    await apiFetch(`/api/prices/${id}`, { method: "DELETE" });
  } catch (error) {
    return toActionResult(error);
  }
  invalidatePricesCache();
  revalidatePath("/admin/precios");
  return { ok: true, message: "Precio dado de baja (borrado lógico)." };
}

// ---------- Reportes ----------

/** StatusReport del backend: 1 = aceptar (crea un precio nuevo), 2 = rechazar. */
export async function resolveReportAction(id: string, accept: boolean): Promise<ActionResult> {
  try {
    await apiFetch(`/api/reports/${id}/resolve`, { method: "POST", json: { status: accept ? 1 : 2 } });
  } catch (error) {
    return toActionResult(error);
  }
  invalidatePricesCache();
  revalidatePath("/admin", "layout");
  return {
    ok: true,
    message: accept
      ? "Reporte aceptado: se creó un precio nuevo con origen «Sugerencia aceptada»."
      : "Reporte rechazado. El precio publicado no cambia.",
  };
}

// ---------- Usuarios ----------

export async function deleteUserAction(id: string): Promise<ActionResult> {
  try {
    await apiFetch(`/api/users/${id}`, { method: "DELETE" });
  } catch (error) {
    return toActionResult(error);
  }
  revalidatePath("/admin/usuarios");
  return { ok: true, message: "Usuario dado de baja (borrado lógico)." };
}
