"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import type { BackendComparisonResult } from "@/lib/comparacion";
import {
  mapShoppingListItem,
  mapShoppingListSummary,
  type ShoppingListDto,
  type ShoppingListItem,
  type ShoppingListItemDto,
  type ShoppingListSummary,
} from "@/lib/listas";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string; status?: number };

function toActionError(error: unknown): { ok: false; error: string; status?: number } {
  if (error instanceof ApiError) {
    if (error.status === 401) redirect("/salir");
    const firstFieldError = Object.values(error.fieldErrors)[0]?.[0];
    return { ok: false, error: firstFieldError || error.message, status: error.status };
  }
  return { ok: false, error: "Ocurrió un error inesperado. Probá de nuevo." };
}

function revalidateListPaths(listId?: string) {
  revalidatePath("/listas");
  if (listId) {
    revalidatePath(`/listas/${listId}`);
    revalidatePath(`/listas/${listId}/comparar`);
  }
}

export async function createListAction(
  nameList: string,
  referencePrice: number,
): Promise<ActionResult<ShoppingListSummary>> {
  try {
    const dto = await apiFetch<ShoppingListDto>("/api/shoppinglists", {
      method: "POST",
      json: { nameList, referencePrice },
    });
    revalidateListPaths();
    return { ok: true, data: mapShoppingListSummary(dto, 0) };
  } catch (error) {
    return toActionError(error);
  }
}

export async function updateListAction(
  listId: string,
  nameList: string,
  referencePrice: number,
): Promise<ActionResult<ShoppingListSummary>> {
  try {
    const dto = await apiFetch<ShoppingListDto>(`/api/shoppinglists/${listId}`, {
      method: "PUT",
      json: { nameList, referencePrice },
    });
    revalidateListPaths(listId);
    return { ok: true, data: mapShoppingListSummary(dto) };
  } catch (error) {
    return toActionError(error);
  }
}

export async function deleteListAction(listId: string): Promise<ActionResult> {
  try {
    await apiFetch(`/api/shoppinglists/${listId}`, { method: "DELETE" });
    revalidateListPaths();
    return { ok: true, data: undefined };
  } catch (error) {
    return toActionError(error);
  }
}

export async function addListItemAction(
  shoppingListId: string,
  productId: string,
  amount = 1,
): Promise<ActionResult<ShoppingListItem>> {
  try {
    const dto = await apiFetch<ShoppingListItemDto>("/api/shoppinglistitems", {
      method: "POST",
      json: { shoppingListId, productId, amount },
    });
    revalidateListPaths(shoppingListId);
    return { ok: true, data: mapShoppingListItem(dto) };
  } catch (error) {
    return toActionError(error);
  }
}

export async function updateListItemAction(
  shoppingListId: string,
  itemId: string,
  amount: number,
): Promise<ActionResult<ShoppingListItem>> {
  try {
    const dto = await apiFetch<ShoppingListItemDto>(`/api/shoppinglistitems/${itemId}`, {
      method: "PUT",
      json: { amount },
    });
    revalidateListPaths(shoppingListId);
    return { ok: true, data: mapShoppingListItem(dto) };
  } catch (error) {
    return toActionError(error);
  }
}

export async function deleteListItemAction(
  shoppingListId: string,
  itemId: string,
): Promise<ActionResult> {
  try {
    await apiFetch(`/api/shoppinglistitems/${itemId}`, { method: "DELETE" });
    revalidateListPaths(shoppingListId);
    return { ok: true, data: undefined };
  } catch (error) {
    return toActionError(error);
  }
}

export async function clearListItemsAction(
  shoppingListId: string,
  itemIds: string[],
): Promise<ActionResult> {
  try {
    await Promise.all(
      itemIds.map((itemId) => apiFetch(`/api/shoppinglistitems/${itemId}`, { method: "DELETE" })),
    );
    revalidateListPaths(shoppingListId);
    return { ok: true, data: undefined };
  } catch (error) {
    return toActionError(error);
  }
}

export async function createCustomCategoryAction(
  name: string,
): Promise<ActionResult<{ id: string; name: string }>> {
  try {
    const dto = await apiFetch<{ id: string; name: string }>("/api/customcategories", {
      method: "POST",
      json: { name },
    });
    return { ok: true, data: { id: dto.id, name: dto.name } };
  } catch (error) {
    return toActionError(error);
  }
}

export async function deleteCustomCategoryAction(id: string): Promise<ActionResult> {
  try {
    await apiFetch(`/api/customcategories/${id}`, { method: "DELETE" });
    return { ok: true, data: undefined };
  } catch (error) {
    return toActionError(error);
  }
}

export async function addProductToCustomCategoryAction(
  customCategoryId: string,
  productId: string,
): Promise<ActionResult<{ linkId: string; productId: string }>> {
  try {
    const dto = await apiFetch<{ id: string; productId: string }>("/api/productcustomcategories", {
      method: "POST",
      json: { customCategoryId, productId },
    });
    return { ok: true, data: { linkId: dto.id, productId: dto.productId } };
  } catch (error) {
    return toActionError(error);
  }
}

export async function removeProductFromCustomCategoryAction(linkId: string): Promise<ActionResult> {
  try {
    await apiFetch(`/api/productcustomcategories/${linkId}`, { method: "DELETE" });
    return { ok: true, data: undefined };
  } catch (error) {
    return toActionError(error);
  }
}

export async function getListComparisonAction(
  shoppingListId: string,
): Promise<ActionResult<BackendComparisonResult | null>> {
  try {
    const data = await apiFetch<BackendComparisonResult>(`/api/shoppinglists/${shoppingListId}/comparison`);
    return { ok: true, data };
  } catch (error) {
    if (error instanceof ApiError && error.status === 400) {
      return { ok: true, data: null };
    }
    return toActionError(error);
  }
}
