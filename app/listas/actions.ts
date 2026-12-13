"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import { ActionResult, toActionError } from "@/lib/actions";
import type { BackendComparisonResult } from "@/lib/comparacion";
import {
  mapShoppingListItem,
  mapShoppingListSummary,
  type ShoppingListDto,
  type ShoppingListItem,
  type ShoppingListItemDto,
  type ShoppingListSummary,
} from "@/lib/listas";

/** Igual que toActionError, pero además manda a /salir si la sesión expiró. */
function toListasError<T = void>(error: unknown): ActionResult<T> {
  if (error instanceof ApiError && error.status === 401) redirect("/salir");
  return toActionError(error) as ActionResult<T>;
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
    return toListasError(error);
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
    return toListasError(error);
  }
}

export async function deleteListAction(listId: string): Promise<ActionResult> {
  try {
    await apiFetch(`/api/shoppinglists/${listId}`, { method: "DELETE" });
    revalidateListPaths();
    return { ok: true, data: undefined };
  } catch (error) {
    return toListasError(error);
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
    return toListasError(error);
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
    return toListasError(error);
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
    return toListasError(error);
  }
}

export async function clearListItemsAction(
  shoppingListId: string,
  itemIds: string[],
): Promise<ActionResult> {
  if (itemIds.length === 0) {
    revalidateListPaths(shoppingListId);
    return { ok: true, data: undefined };
  }

  // Secuencial y tolerante a fallos: si uno falla, seguimos con el resto y avisamos
  // cuántos quedaron. Un 404 significa que el ítem ya no estaba: lo damos por borrado.
  const failed: string[] = [];
  for (const itemId of itemIds) {
    try {
      await apiFetch(`/api/shoppinglistitems/${itemId}`, { method: "DELETE" });
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) continue;
      if (error instanceof ApiError && error.status === 401) redirect("/salir");
      failed.push(itemId);
    }
  }

  revalidateListPaths(shoppingListId);

  if (failed.length > 0) {
    return {
      ok: false,
      error: failed.length === itemIds.length
        ? "No pudimos vaciar la lista. Probá de nuevo."
        : `Quitamos ${itemIds.length - failed.length} de ${itemIds.length} productos. Probá de nuevo para terminar.`,
    };
  }

  return { ok: true, data: undefined };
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
    return toListasError(error);
  }
}

export async function deleteCustomCategoryAction(id: string): Promise<ActionResult> {
  try {
    await apiFetch(`/api/customcategories/${id}`, { method: "DELETE" });
    return { ok: true, data: undefined };
  } catch (error) {
    return toListasError(error);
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
    return toListasError(error);
  }
}

export async function removeProductFromCustomCategoryAction(linkId: string): Promise<ActionResult> {
  try {
    await apiFetch(`/api/productcustomcategories/${linkId}`, { method: "DELETE" });
    return { ok: true, data: undefined };
  } catch (error) {
    return toListasError(error);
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
    return toListasError(error);
  }
}

