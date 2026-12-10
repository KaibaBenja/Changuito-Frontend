"use server";

import { getToken } from "@/lib/api";
import { getCategories, type Product } from "@/lib/catalogo";
import { readChanges, writeChanges } from "@/lib/demo-store";
import { getProducts, PRODUCTS_COOKIE } from "@/lib/productos";
import { isAdminToken } from "@/lib/role";
import { RETAILS_COOKIE, type StoredRetail } from "@/lib/sucursales";

// Alta, edición y baja de productos y comercios (solo Admin), con las reglas del backend
// salvo la imagen, que acá es opcional (se muestra el ícono de la categoría).
// Con el backend: POST / PUT / DELETE sobre /products, /retails, /addresses y /schedules.

export type SaveResult = { ok: boolean; message?: string; errors?: Record<string, string> };

export type ProductInput = {
  id?: string;
  name: string;
  brand: string;
  unitOfMeasurement: string;
  categoryId: string;
  image: string;
  description: string;
};

export type RetailInput = {
  id?: string;
  name: string;
  zone: string;
  dataSource: string;
  url: string;
  streetName: string;
  number: string;
  latitude: string;
  longitude: string;
  /** Un elemento por día (0 = domingo). Vacíos = cerrado. */
  hours: { opening: string; closing: string }[];
};

const NOT_ALLOWED: SaveResult = { ok: false, message: "No tenés permiso para hacer esto." };
const FULL: SaveResult = { ok: false, message: "No hay más espacio para cambios de prueba en este navegador." };

const isAdmin = async () => isAdminToken(await getToken());
const isUrl = (value: string) => /^https?:\/\/\S+$/i.test(value);

function required(errors: Record<string, string>, field: string, value: string, max: number) {
  if (!value) errors[field] = "Este dato es obligatorio.";
  else if (value.length > max) errors[field] = `Máximo ${max} caracteres.`;
}

export async function saveProduct(input: ProductInput): Promise<SaveResult> {
  if (!(await isAdmin())) return NOT_ALLOWED;

  const product: Product = {
    id: input.id ?? `p-${crypto.randomUUID().slice(0, 8)}`,
    name: input.name.trim(),
    brand: input.brand.trim(),
    unitOfMeasurement: input.unitOfMeasurement.trim(),
    categoryId: input.categoryId,
    image: input.image.trim(),
    description: input.description.trim() || undefined,
  };
  const errors: Record<string, string> = {};
  required(errors, "name", product.name, 100);
  required(errors, "brand", product.brand, 100);
  required(errors, "unitOfMeasurement", product.unitOfMeasurement, 20);
  if (!(await getCategories()).some((c) => c.id === product.categoryId)) errors.categoryId = "Elegí una categoría.";
  if (product.image && (!isUrl(product.image) || product.image.length > 500)) errors.image = "Usá una dirección que empiece con http:// o https://.";
  if ((product.description?.length ?? 0) > 1000) errors.description = "Máximo 1000 caracteres.";
  if (Object.keys(errors).length > 0) return { ok: false, errors };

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

  const name = input.name.trim();
  const zone = input.zone.trim();
  const url = input.url.trim();
  const streetName = input.streetName.trim();
  const latitude = input.latitude.trim();
  const longitude = input.longitude.trim();
  const number = Number(input.number);

  const errors: Record<string, string> = {};
  required(errors, "name", name, 100);
  required(errors, "zone", zone, 100);
  required(errors, "streetName", streetName, 100);
  if (!Number.isInteger(number) || number <= 0) errors.number = "Ingresá una altura mayor a 0.";
  const inRange = (v: string, limit: number) => v !== "" && Math.abs(Number(v)) <= limit;
  if (!inRange(latitude, 90)) errors.latitude = "Número entre -90 y 90, con punto decimal.";
  if (!inRange(longitude, 180)) errors.longitude = "Número entre -180 y 180, con punto decimal.";
  if (url && (!isUrl(url) || url.length > 500)) errors.url = "Usá una dirección que empiece con http:// o https://.";
  const badDay = input.hours.some(({ opening, closing }) => (opening || closing) && !(opening && closing && closing > opening));
  if (badDay) errors.hours = "En cada día abierto, completá los dos horarios y que el cierre sea posterior.";
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const retail: StoredRetail = {
    id: input.id ?? `r-${crypto.randomUUID().slice(0, 8)}`,
    name,
    zone,
    url: url || undefined,
    dataSource: input.dataSource || undefined,
    address: { latitude, longitude, streetName, retailNumberStreet: number },
    hours: input.hours.map(({ opening, closing }) => (opening ? `${opening}-${closing}` : "")),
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
