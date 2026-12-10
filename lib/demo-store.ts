import "server-only";
import { cookies } from "next/headers";

// Altas, cambios y bajas del panel mientras no esté conectado el backend:
// se guardan en una cookie de este navegador, por encima de los datos de ejemplo.

export type Changes<T> = { saved: Record<string, T>; removed: string[] };

/** Una cookie admite unos 4 KB. */
const MAX_BYTES = 3800;

export async function readChanges<T>(name: string): Promise<Changes<T>> {
  const raw = (await cookies()).get(name)?.value;
  try {
    const data = raw ? (JSON.parse(raw) as Changes<T>) : null;
    if (data?.saved && Array.isArray(data.removed)) return data;
  } catch {
    // Cookie rota: se ignora
  }
  return { saved: {}, removed: [] };
}

/** false si no entra en la cookie. */
export async function writeChanges<T>(name: string, changes: Changes<T> | Record<string, unknown>): Promise<boolean> {
  const value = JSON.stringify(changes);
  if (encodeURIComponent(value).length > MAX_BYTES) return false;
  (await cookies()).set(name, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return true;
}

/** Aplica bajas, cambios y altas sobre la lista de ejemplo. */
export function applyChanges<T extends { id: string }>(items: T[], changes: Changes<T>): T[] {
  const ids = new Set(items.map((item) => item.id));
  return [
    ...items.map((item) => changes.saved[item.id] ?? item),
    ...Object.values(changes.saved).filter((item) => !ids.has(item.id)),
  ].filter((item) => !changes.removed.includes(item.id));
}
