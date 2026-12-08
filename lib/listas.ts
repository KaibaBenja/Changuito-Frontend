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

export async function getMyLists(): Promise<ShoppingListSummary[]> {
  return LISTS.map(({ id, nameList, referencePrice, itemsCount, lastModifiedAt }) =>
    ({ id, nameList, referencePrice, itemsCount, lastModifiedAt }));
}

export async function getListById(id: string): Promise<ShoppingListDetail | null> {
  return LISTS.find((list) => list.id === id) ?? null;
}
