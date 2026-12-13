"use server";

import { revalidatePath } from "next/cache";
import { ApiError, apiFetch, getToken } from "@/lib/api";
import type { BackendComparisonResult } from "@/lib/comparacion";
import type { ShoppingListDto } from "@/lib/listas";

export type CompareActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string; status?: number };

/**
 * Compara una lista armada en el momento sin necesidad de iniciar sesión (POST /api/comparisons).
 */
export async function compareAdHocAction(
  items: { productId: string; amount: number }[],
): Promise<CompareActionResult<BackendComparisonResult | null>> {
  if (items.length === 0) return { ok: true, data: null };

  try {
    const data = await apiFetch<BackendComparisonResult>("/api/comparisons", {
      method: "POST",
      json: { items },
      auth: false,
    });
    return { ok: true, data };
  } catch (error) {
    if (error instanceof ApiError) {
      const firstField = Object.values(error.fieldErrors)[0]?.[0];
      return { ok: false, error: firstField || error.message, status: error.status };
    }
    return { ok: false, error: "No pudimos comparar los precios en este momento." };
  }
}

/**
 * Guarda una lista armada en el comparador rápido dentro de la cuenta del usuario autenticado.
 * Requiere sesión activa (si no hay token devuelve 401).
 */
export async function saveDraftAsListAction(
  nameList: string,
  referencePrice: number,
  items: { productId: string; amount: number }[],
): Promise<CompareActionResult<{ id: string }>> {
  if (!(await getToken())) {
    return { ok: false, error: "Iniciá sesión para guardar tu lista.", status: 401 };
  }

  try {
    const created = await apiFetch<ShoppingListDto>("/api/shoppinglists", {
      method: "POST",
      json: { nameList, referencePrice },
    });

    if (items.length > 0) {
      try {
        // Secuencial: si un ítem falla, no dejamos una lista incompleta.
        for (const item of items) {
          await apiFetch("/api/shoppinglistitems", {
            method: "POST",
            json: { shoppingListId: created.id, productId: item.productId, amount: item.amount },
          });
        }
      } catch (error) {
        // Compensación: borramos la lista recién creada antes de devolver el error.
        await apiFetch(`/api/shoppinglists/${created.id}`, { method: "DELETE" }).catch(() => {});
        throw error;
      }
    }

    revalidatePath("/listas");
    return { ok: true, data: { id: created.id } };
  } catch (error) {
    if (error instanceof ApiError) {
      const firstField = Object.values(error.fieldErrors)[0]?.[0];
      return { ok: false, error: firstField || error.message, status: error.status };
    }
    return { ok: false, error: "No pudimos guardar la lista. Probá de nuevo." };
  }
}
