import "server-only";
import { cookies } from "next/headers";

// Precios en borrador. El backend no tiene endpoints para esto: se guardan en una
// cookie de este navegador (priceId → valor) hasta publicar la tanda.

const COOKIE = "changuito_borradores";
/** Una cookie admite unos 4 KB. */
const MAX_BYTES = 3800;

export type Drafts = Record<string, number>;

export async function readDrafts(): Promise<Drafts> {
  const raw = (await cookies()).get(COOKIE)?.value;
  try {
    return raw ? (JSON.parse(raw) as Drafts) : {};
  } catch {
    return {};
  }
}

/** false si no entra en la cookie. */
export async function writeDrafts(drafts: Drafts): Promise<boolean> {
  const value = JSON.stringify(drafts);
  if (encodeURIComponent(value).length > MAX_BYTES) return false;
  (await cookies()).set(COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return true;
}
