"use server";

import { getToken } from "@/lib/api";
import { getCategories, type Product } from "@/lib/catalogo";
import { readChanges, writeChanges } from "@/lib/demo-store";
import { getProducts, PRODUCTS_COOKIE } from "@/lib/productos";
import { isAdminToken } from "@/lib/role";
import { productSchema, retailSchema, type ProductInput, type RetailInput } from "@/lib/schemas";
import { RETAILS_COOKIE, type StoredRetail } from "@/lib/sucursales";

// Alta, edición y baja de productos y comercios (solo Admin), con las reglas del backend
// salvo la imagen, que acá es opcional (se muestra el ícono de la categoría).
// Con el backend: POST / PUT / DELETE sobre /products, /retails, /addresses y /schedules.

export type SaveResult = { ok: boolean; message?: string; errors?: Record<string, string> };

const NOT_ALLOWED: SaveResult = { ok: false, message: "No tenés permiso para hacer esto." };
const FULL: SaveResult = { ok: false, message: "No hay más espacio para cambios de prueba en este navegador." };

const isAdmin = async () => isAdminToken(await getToken());

/** Primer mensaje de cada campo que no pasó la validación. */
const fieldErrors = (issues: { path: PropertyKey[]; message: string }[]) =>
  Object.fromEntries(issues.map((issue) => [String(issue.path[0]), issue.message]).reverse());

export async function saveProduct(input: ProductInput): Promise<SaveResult> {
  if (!(await isAdmin())) return NOT_ALLOWED;

  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error.issues) };
  const data = parsed.data;
  if (!(await getCategories()).some((c) => c.id === data.categoryId)) {
    return { ok: false, errors: { categoryId: "Elegí una categoría." } };
  }
  const product: Product = {
    ...data,
    id: data.id ?? `p-${crypto.randomUUID().slice(0, 8)}`,
    description: data.description || undefined,
  };

  const changes = await readChanges<Product>(PRODUCTS_COOKIE);
  changes.saved[product.id] = product;
  return (await writeChanges(PRODUCTS_COOKIE, changes)) ? { ok: true } : FULL;
}

export async function deleteProduct(id: string): Promise<SaveResult> {
  if (!(await isAdmin())) return NOT_ALLOWED;
  if (!(await getProducts()).some((p) => p.id === id)) return { ok: false, message: "Ese producto ya no existe." };

  const changes = await readChanges<Product>(PRODUCTS_COOKIE);
  delete changes.saved[id];
  changes.removed.push(id);
  return (await writeChanges(PRODUCTS_COOKIE, changes)) ? { ok: true } : FULL;
}

export async function saveRetail(input: RetailInput): Promise<SaveResult> {
  if (!(await isAdmin())) return NOT_ALLOWED;

  const parsed = retailSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error.issues) };
  const { id, name, zone, url, dataSource, latitude, longitude, streetName, number, hours } = parsed.data;
  const retail: StoredRetail = {
    id: id ?? `r-${crypto.randomUUID().slice(0, 8)}`,
    name,
    zone,
    url: url || undefined,
    dataSource: dataSource || undefined,
    address: { latitude, longitude, streetName, retailNumberStreet: Number(number) },
    hours: hours.map(({ opening, closing }) => (opening ? `${opening}-${closing}` : "")),
  };
  const changes = await readChanges<StoredRetail>(RETAILS_COOKIE);
  changes.saved[retail.id] = retail;
  return (await writeChanges(RETAILS_COOKIE, changes)) ? { ok: true } : FULL;
}

export async function deleteRetail(id: string): Promise<SaveResult> {
  if (!(await isAdmin())) return NOT_ALLOWED;

  const changes = await readChanges<StoredRetail>(RETAILS_COOKIE);
  delete changes.saved[id];
  changes.removed.push(id);
  return (await writeChanges(RETAILS_COOKIE, changes)) ? { ok: true } : FULL;
}
