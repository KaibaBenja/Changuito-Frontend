import "server-only";
import { redirect } from "next/navigation";
import { ApiError, apiFetch, getToken, getUserId } from "./api";

// Campos según ShoppingListResponseDto y ShoppingListItemResponseDto del backend
export type ShoppingListSummary = {
  id: string;
  nameList: string;
  referencePrice: number;
  itemsCount: number;
  lastModifiedAt: string;
};

export type ShoppingListItem = {
  id: string;
  productId: string;
  amount: number;
};

export type ShoppingListDetail = ShoppingListSummary & {
  items: ShoppingListItem[];
};

export type ShoppingListItemDto = {
  id: string;
  shoppingListId: string;
  productId: string;
  productName?: string | null;
  productBrand?: string | null;
  unitOfMeasurement?: string | null;
  amount: number;
  createdAt: string;
  lastModifiedAt?: string | null;
};

export type ShoppingListDto = {
  id: string;
  nameList: string;
  referencePrice: number;
  userId: string;
  createdAt: string;
  lastModifiedAt?: string | null;
  items?: ShoppingListItemDto[] | null;
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function mapShoppingListItem(dto: ShoppingListItemDto): ShoppingListItem {
  return {
    id: dto.id,
    productId: dto.productId,
    amount: Number(dto.amount),
  };
}

export function mapShoppingListSummary(dto: ShoppingListDto, itemsCount?: number): ShoppingListSummary {
  return {
    id: dto.id,
    nameList: dto.nameList,
    referencePrice: Number(dto.referencePrice),
    itemsCount: itemsCount ?? dto.items?.length ?? 0,
    lastModifiedAt: dto.lastModifiedAt ?? dto.createdAt,
  };
}

export function mapShoppingListDetail(dto: ShoppingListDto): ShoppingListDetail {
  const items = (dto.items ?? []).map(mapShoppingListItem);
  return {
    ...mapShoppingListSummary(dto, items.length),
    items,
  };
}

/**
 * Listas de compras del usuario autenticado (GET /api/shoppinglists).
 * Como el endpoint de listado no incluye los ítems, consulta los ítems de cada lista
 * en paralelo para mostrar el contador real de artículos.
 */
export async function getMyLists(): Promise<ShoppingListSummary[]> {
  if (!(await getToken())) redirect("/login");

  try {
    // Al Admin la API le manda las de todos: acá se muestran solo las propias
    const userId = await getUserId();
    const lists = (await apiFetch<ShoppingListDto[]>("/api/shoppinglists")).filter((l) => l.userId === userId);
    const counts = await Promise.all(
      lists.map(async (list) => {
        if (list.items && list.items.length > 0) return list.items.length;
        try {
          const items = await apiFetch<ShoppingListItemDto[]>(`/api/shoppinglistitems/by-list/${list.id}`);
          return items.length;
        } catch {
          return 0;
        }
      }),
    );

    return lists.map((list, i) => mapShoppingListSummary(list, counts[i]));
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      redirect("/salir");
    }
    throw error;
  }
}

/**
 * Detalle de una lista de compras con sus ítems (GET /api/shoppinglists/{id}).
 * Devuelve null si el id no es válido o el backend responde 403/404.
 */
export async function getListById(id: string): Promise<ShoppingListDetail | null> {
  if (!(await getToken())) redirect("/login");
  if (!UUID_REGEX.test(id)) return null;

  try {
    const dto = await apiFetch<ShoppingListDto>(`/api/shoppinglists/${id}`);
    return mapShoppingListDetail(dto);
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) redirect("/salir");
      if (error.status === 403 || error.status === 404) return null;
    }
    throw error;
  }
}
