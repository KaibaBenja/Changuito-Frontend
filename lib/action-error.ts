import "server-only";
import { redirect } from "next/navigation";
import { ApiError } from "@/lib/api";

/** Mensaje para mostrar cuando falla un pedido desde un Server Action. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) redirect("/salir");
    return Object.values(error.fieldErrors)[0]?.[0] ?? error.message;
  }
  return "Ocurrió un error inesperado. Probá de nuevo.";
}
