import "server-only";
import { applyChanges, readChanges } from "@/lib/demo-store";

// Listas de compras del usuario.
// Por ahora son datos de ejemplo: cuando el backend tenga los endpoints,
// getMyLists() pasa a ser apiFetch<ShoppingListSummary[]>("/shopping-lists")
// y getListById(id) pasa a ser apiFetch<ShoppingListDetail>(`/shopping-lists/${id}`).

// Campos según la entidad ShoppingList del backend (+ cantidad de ítems y fecha de modificación)
export type ShoppingListSummary = {
  id: string;
  nameList: string;
  referencePrice: number;
  itemsCount: number;
  lastModifiedAt: string;
};

// Campos según la entidad ShoppingListItem del backend
export type ShoppingListItem = {
  id: string;
  productId: string;
  amount: number;
};

export type ShoppingListDetail = ShoppingListSummary & {
  items: ShoppingListItem[];
};

export const LISTS_COOKIE = "changuito_listas";

/** Lista guardada en la cookie, compacta: items = [productId, cantidad]. */
export type StoredList = { id: string; n: string; r: number; t: string; i: [string, number][] };

const hoursAgo = (h: number) => new Date(Date.now() - h * 60 * 60 * 1000).toISOString();

// [productId, cantidad]
type ItemSeed = [string, number];

const SAMPLE: { id: string; nameList: string; referencePrice: number; lastModifiedAt: string; items: ItemSeed[] }[] = [
  {
    id: "1", nameList: "Compras del mes", referencePrice: 95000, lastModifiedAt: hoursAgo(2),
    items: [["p1", 2], ["p3", 2], ["p4", 4], ["p5", 1], ["p7", 2], ["p9", 6], ["p11", 1], ["p13", 2], ["p23", 1], ["p24", 2], ["p25", 2]],
  },
  {
    id: "2", nameList: "Cena familiar", referencePrice: 28000, lastModifiedAt: hoursAgo(26),
    items: [["p18", 1], ["p20", 1], ["p22", 2], ["p13", 1], ["p16", 1]],
  },
  { id: "3", nameList: "Lácteos", referencePrice: 12000, lastModifiedAt: hoursAgo(24 * 5), items: [["p9", 4], ["p10", 1], ["p12", 1]] },
  { id: "4", nameList: "Limpieza del hogar", referencePrice: 22500, lastModifiedAt: hoursAgo(24 * 9), items: [["p23", 2], ["p24", 2], ["p25", 1], ["p26", 1]] },
  { id: "5", nameList: "Asado del domingo", referencePrice: 40000, lastModifiedAt: hoursAgo(24 * 13), items: [["p18", 2], ["p19", 1], ["p20", 1], ["p14", 3]] },
];

const LISTS: ShoppingListDetail[] = SAMPLE.map((list) => ({
  ...list,
  itemsCount: list.items.length,
  items: list.items.map(([productId, amount]) => ({ id: `${list.id}-${productId}`, productId, amount })),
}));

const toDetail = ({ id, n, r, t, i }: StoredList): ShoppingListDetail => ({
  id, nameList: n, referencePrice: r, lastModifiedAt: t, itemsCount: i.length,
  items: i.map(([productId, amount]) => ({ id: `${id}-${productId}`, productId, amount })),
});

/** Ejemplos más lo que el usuario creó, cambió o borró en este navegador. */
async function allLists(): Promise<ShoppingListDetail[]> {
  const changes = await readChanges<StoredList>(LISTS_COOKIE);
  const saved = Object.fromEntries(Object.values(changes.saved).map((l) => [l.id, toDetail(l)]));
  return applyChanges(LISTS, { saved, removed: changes.removed });
}

export async function getMyLists(): Promise<ShoppingListSummary[]> {
  const lists = await allLists();
  return lists
    .map(({ id, nameList, referencePrice, itemsCount, lastModifiedAt }) =>
      ({ id, nameList, referencePrice, itemsCount, lastModifiedAt }))
    .sort((a, b) => b.lastModifiedAt.localeCompare(a.lastModifiedAt));
}

export async function getListById(id: string): Promise<ShoppingListDetail | null> {
  return (await allLists()).find((list) => list.id === id) ?? null;
}
