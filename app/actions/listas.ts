"use server";

import { getToken } from "@/lib/api";
import { readChanges, writeChanges } from "@/lib/demo-store";
import { getListById, getMyLists, LISTS_COOKIE, type ShoppingListItem, type StoredList } from "@/lib/listas";

// Crear, cambiar y borrar listas, con las reglas del backend.
// Con el backend: POST / PUT / DELETE sobre /shoppinglists.

export type ListResult = { ok: boolean; message?: string; field?: "name" | "price" };

export type ListInput = {
  nameList: string;
  referencePrice: number;
  items: Pick<ShoppingListItem, "productId" | "amount">[];
};

const FAILED: ListResult = { ok: false, message: "No se pudo guardar. Probá de nuevo." };
const FULL: ListResult = { ok: false, message: "No hay más espacio para cambios de prueba en este navegador." };

async function store(id: string, input: ListInput): Promise<ListResult> {
  if (!(await getToken())) return FAILED;

  const name = input.nameList.trim();
  if (!name) return { ok: false, field: "name", message: "Ingresá un nombre." };
  if (name.length > 100) return { ok: false, field: "name", message: "Máximo 100 caracteres." };
  const repeated = (await getMyLists()).some((l) => l.id !== id && l.nameList.toLowerCase() === name.toLowerCase());
  if (repeated) return { ok: false, field: "name", message: "Ya tenés una lista con ese nombre." };
  if (!Number.isFinite(input.referencePrice) || input.referencePrice < 0) {
    return { ok: false, field: "price", message: "El precio no puede ser negativo." };
  }
  if (input.items.some((i) => !Number.isInteger(i.amount) || i.amount < 1)) return FAILED;

  const changes = await readChanges<StoredList>(LISTS_COOKIE);
  changes.saved[id] = {
    id, n: name, r: input.referencePrice, t: new Date().toISOString(),
    i: input.items.map((i) => [i.productId, i.amount]),
  };
  return (await writeChanges(LISTS_COOKIE, changes)) ? { ok: true } : FULL;
}

export async function createList(nameList: string, referencePrice: number): Promise<ListResult> {
  return store(`l-${crypto.randomUUID().slice(0, 8)}`, { nameList, referencePrice, items: [] });
}

export async function saveList(id: string, input: ListInput): Promise<ListResult> {
  if (!(await getListById(id))) return FAILED;
  return store(id, input);
}

export async function deleteList(id: string): Promise<ListResult> {
  if (!(await getToken())) return FAILED;

  const changes = await readChanges<StoredList>(LISTS_COOKIE);
  delete changes.saved[id];
  changes.removed.push(id);
  return (await writeChanges(LISTS_COOKIE, changes)) ? { ok: true } : FULL;
}
