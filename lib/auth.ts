import "server-only";
import { cookies } from "next/headers";
import { apiFetch, TOKEN_COOKIE } from "./api";

// Rutas de autenticación del backend. El repo todavía no tiene controllers:
// si Fabián las define con otro nombre, se cambian solo acá.
export const AUTH_ROUTES = {
  register: "/auth/register",
  login: "/auth/login",
} as const;

/** Pantalla a la que va el usuario cuando inicia sesión o se registra. */
export const HOME_AFTER_LOGIN = "/listas";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/** Busca el JWT en la respuesta del backend, sin importar cómo lo llame. */
export function extractToken(data: unknown): string | undefined {
  if (typeof data === "string" && data.split(".").length === 3) return data;
  if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    const token = d.token ?? d.accessToken ?? d.jwt;
    if (typeof token === "string" && token) return token;
  }
  return undefined;
}

/** Fecha de vencimiento del JWT (campo exp). Solo para la cookie: la firma la valida el backend. */
function tokenExpiration(token: string): Date {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
    if (typeof payload.exp === "number") return new Date(payload.exp * 1000);
  } catch {
    // Token sin payload legible
  }
  return new Date(Date.now() + SEVEN_DAYS_MS);
}

/**
 * Guarda el JWT en una cookie httpOnly (el navegador no lo puede leer con JavaScript).
 * remember = true: la cookie dura lo mismo que el token.
 * remember = false: la cookie se borra al cerrar el navegador.
 */
export async function saveSession(token: string, remember = true) {
  (await cookies()).set(TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    ...(remember ? { expires: tokenExpiration(token) } : {}),
  });
}

/** Inicia sesión en el backend y guarda el token. Lanza ApiError si falla. */
export async function loginWithCredentials(email: string, password: string, remember = true) {
  const data = await apiFetch(AUTH_ROUTES.login, {
    method: "POST",
    json: { email, password },
    auth: false,
  });
  const token = extractToken(data);
  if (!token) throw new Error("El backend no devolvió un token al iniciar sesión.");
  await saveSession(token, remember);
}

/** Cierra la sesión borrando la cookie del token. */
export async function deleteSession() {
  (await cookies()).delete(TOKEN_COOKIE);
}
