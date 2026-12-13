"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import { toActionError } from "@/lib/actions";
import { WEEK_DAYS, type ActionResult, type FormState } from "@/lib/admin";
import { requireAdmin } from "@/lib/admin.server";
import { invalidatePricesCache } from "@/lib/admin.server";
import { invalidateProductsCache } from "@/lib/catalogo.server";

// ---------- Utilidades ----------

const fail = (error: string, fieldErrors: Record<string, string> = {}): FormState => ({ ok: false, error, fieldErrors });
const done = (message: string): FormState => ({ ok: true, message, fieldErrors: {} });

/** ProblemDetails de ASP.NET → errores por campo ("Name" → "name"). */
function toFormState(error: unknown): FormState {
  if (error instanceof ApiError && error.status === 401) redirect("/salir");
  const result = toActionError(error);
  if (result.ok) return done(result.message ?? "Listo.");
  const fieldErrors: Record<string, string> = {};
  for (const [key, message] of Object.entries(result.fieldErrors ?? {})) {
    fieldErrors[key.charAt(0).toLowerCase() + key.slice(1)] = message;
  }
  return fail(Object.keys(fieldErrors).length > 0 ? "Revisá los campos marcados." : result.error, fieldErrors);
}

function toActionResult(error: unknown): ActionResult {
  if (error instanceof ApiError && error.status === 401) redirect("/salir");
  const result = toActionError(error);
  if (result.ok) return { ok: true, message: result.message };
  const firstField = Object.values(result.fieldErrors ?? {})[0];
  return { ok: false, error: firstField ?? result.error };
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

type SubmittedSchedule = { day: number; opening: string; closing: string };
type ExistingSchedule = { id: string; day: number | string; opening: string; closing: string };

/** Lee los horarios por día del formulario. Un día con ambos campos vacíos no se toca. */
function parseScheduleFields(formData: FormData): { schedules: SubmittedSchedule[]; errors: Record<string, string> } {
  const schedules: SubmittedSchedule[] = [];
  const errors: Record<string, string> = {};

  for (const day of WEEK_DAYS) {
    const opening = text(formData, `schedule-${day}-opening`);
    const closing = text(formData, `schedule-${day}-closing`);
    if (!opening && !closing) continue;
    if (!opening) {
      errors[`schedule-${day}-opening`] = "Completá la apertura.";
      continue;
    }
    if (!closing) {
      errors[`schedule-${day}-closing`] = "Completá el cierre.";
      continue;
    }
    if (closing <= opening) {
      errors[`schedule-${day}-closing`] = "El cierre tiene que ser después de la apertura.";
      continue;
    }
    schedules.push({ day, opening, closing });
  }

  return { schedules, errors };
}

/** "08:00:00" → "08:00" para comparar con los valores del input. */
const hhmm = (time: string) => time.slice(0, 5);

// ---------- Categorías ----------

export async function saveCategoryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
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
  await requireAdmin();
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
  await requireAdmin();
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
  await requireAdmin();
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
  await requireAdmin();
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
  const { schedules, errors: scheduleErrors } = parseScheduleFields(formData);

  const errors = required(
    { name: retail.name, zone: retail.zone, street: address.streetName, latitude: address.latitude, longitude: address.longitude },
    { name: "El nombre", zone: "La zona", street: "La calle", latitude: "La latitud", longitude: "La longitud" },
  );
  Object.assign(errors, scheduleErrors);
  if (!Number.isInteger(address.retailNumberStreet) || address.retailNumberStreet <= 0) {
    errors.streetNumber = "La altura tiene que ser un número mayor a 0.";
  }
  if (Object.keys(errors).length) return fail("Revisá los campos marcados.", errors);

  // El backend pide URL como `null` cuando no hay
  const retailBody = { ...retail, URL: retail.url || null };
  delete (retailBody as { url?: string }).url;

  try {
    // Leemos los horarios actuales antes de tocar nada, así solo actualizamos los días modificados.
    let existingSchedules: ExistingSchedule[] = [];
    if (id && schedules.length > 0) {
      const existing = await apiFetch<{ schedules?: ExistingSchedule[] | null }>(`/api/retails/${id}`, { auth: false });
      existingSchedules = existing.schedules ?? [];
    }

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

    if (schedules.length > 0) {
      const dayOf = (d: number | string) =>
        typeof d === "number" ? d : Number.isNaN(Number(d))
          ? ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"].indexOf(d.toLowerCase())
          : Number(d);
      const byDay = new Map(existingSchedules.map((schedule) => [dayOf(schedule.day), schedule]));

      // Solo se tocan los días enviados. Los que quedaron vacíos conservan su horario.
      for (const schedule of schedules) {
        const current = byDay.get(schedule.day);
        if (current && hhmm(current.opening) === schedule.opening && hhmm(current.closing) === schedule.closing) {
          continue;
        }

        const times = { day: schedule.day, opening: `${schedule.opening}:00`, closing: `${schedule.closing}:00` };
        if (current) {
          await apiFetch(`/api/schedules/${current.id}`, { method: "PUT", json: times });
        } else {
          await apiFetch("/api/schedules", { method: "POST", json: { ...times, retailId } });
        }
      }
    }
  } catch (error) {
    return toFormState(error);
  }
  revalidatePath("/admin/supermercados");
  revalidatePath("/mapa");
  return done(id ? "Supermercado actualizado." : "Supermercado creado.");
}

export async function deleteRetailAction(id: string): Promise<ActionResult> {
  await requireAdmin();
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
  await requireAdmin();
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
  await requireAdmin();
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

/** StatusReport del backend: 1 = aprobar (crea un precio nuevo), 2 = rechazar. */
export async function resolveReportAction(id: string, accept: boolean, resolutionNote?: string): Promise<ActionResult> {
  await requireAdmin();
  try {
    await apiFetch(`/api/reports/${id}/resolve`, {
      method: "PATCH",
      json: { status: accept ? 1 : 2, resolutionNote: resolutionNote?.trim() || null },
    });
  } catch (error) {
    return toActionResult(error);
  }
  invalidatePricesCache();
  revalidatePath("/admin", "layout");
  revalidatePath("/admin/reportes");
  return {
    ok: true,
    message: accept
      ? "Reporte aprobado: se creó un precio nuevo con origen «Sugerencia aceptada»."
      : "Reporte rechazado. El precio publicado no cambia.",
  };
}

// ---------- Usuarios ----------

export async function deleteUserAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  try {
    await apiFetch(`/api/users/${id}`, { method: "DELETE" });
  } catch (error) {
    return toActionResult(error);
  }
  revalidatePath("/admin/usuarios");
  return { ok: true, message: "Usuario dado de baja (borrado lógico)." };
}

/** Rol del backend (UserRole: Admin = 1, User = 2). */
export type UserRole = "Admin" | "User";

export async function updateUserRoleAction(id: string, role: UserRole): Promise<ActionResult> {
  const me = await requireAdmin();
  // Espejo del 409 del backend: nadie puede quitarse su propio rol Admin.
  if (me.id === id && role === "User") {
    return { ok: false, error: "No podés quitarte tu propio rol de administrador." };
  }
  try {
    // El backend no registra JsonStringEnumConverter: el enum viaja como número
    // (Admin = 1, User = 2), verificado contra la API local (el texto da 400).
    await apiFetch(`/api/users/${id}/role`, {
      method: "PATCH",
      json: { role: role === "Admin" ? 1 : 2 },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      const known =
        error.message.includes("propio rol de administrador") ||
        error.message.includes("quedaría sin administradores");
      return {
        ok: false,
        error: known ? error.message : "No se pudo cambiar el rol de este usuario. Probá de nuevo.",
      };
    }
    return toActionResult(error);
  }
  revalidatePath("/admin/usuarios");
  return {
    ok: true,
    message: role === "Admin" ? "El usuario ahora es administrador." : "El usuario ya no es administrador.",
  };
}
