import "server-only";
import { redirect } from "next/navigation";
import { ApiError, apiFetch, getToken } from "./api";
import type { BackendComparisonResult } from "./comparacion";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Compara una lista de compras guardada usando GET /api/shoppinglists/{id}/comparison.
 * Devuelve null si la lista está vacía (400) o no existe (403/404).
 */
export async function getListComparison(shoppingListId: string): Promise<BackendComparisonResult | null> {
  if (!(await getToken())) redirect("/login");
  if (!UUID_REGEX.test(shoppingListId)) return null;

  try {
    return await apiFetch<BackendComparisonResult>(`/api/shoppinglists/${shoppingListId}/comparison`);
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) redirect("/salir");
      if (error.status === 400 || error.status === 403 || error.status === 404) return null;
    }
    throw error;
  }
}

/**
 * Compara una lista armada en el momento sin guardarla (POST /api/comparisons, público).
 */
export async function compareAdHoc(
  items: { productId: string; amount: number }[],
): Promise<BackendComparisonResult | null> {
  if (items.length === 0) return null;
  return await apiFetch<BackendComparisonResult>("/api/comparisons", {
    method: "POST",
    json: { items },
    auth: false,
  });
}
