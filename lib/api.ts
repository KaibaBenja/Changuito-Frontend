import "server-only";
import { cookies } from "next/headers";

/**
 * Helper para hablar con la API de Changuito (backend en ASP.NET Core).
 * Ejemplos:
 *   const yo = await apiFetch<Usuario>(`/api/users/${id}`);
 *   const { accessToken } = await apiFetch<{ accessToken: string }>("/api/auth/login", {
 *     method: "POST",
 *     json: { email, password },
 *     auth: false,
 *   });
 */

/** Nombre de la cookie httpOnly donde guardamos el JWT al iniciar sesión. */
export const TOKEN_COOKIE = "changuito_token";

type ApiFetchOptions = Omit<RequestInit, "body"> & {
  /** Cuerpo que se envía como JSON. */
  json?: unknown;
  /** Cuerpo en otro formato (por ejemplo FormData). */
  body?: BodyInit;
  /** Agrega el header Authorization con el token de la cookie. Por defecto: true. */
  auth?: boolean;
};

/** Error de la API con el código HTTP y los mensajes que mandó el backend. */
export class ApiError extends Error {
  constructor(
    message: string,
    /** Código HTTP. 0 si no se pudo conectar con el backend. */
    public readonly status: number,
    /** Errores por campo (validaciones de ASP.NET), si vinieron. */
    public readonly fieldErrors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Devuelve el JWT guardado en la cookie, o undefined si no hay sesión. */
export async function getToken(): Promise<string | undefined> {
  return (await cookies()).get(TOKEN_COOKIE)?.value;
}

/** Id del usuario logueado (claim `sub` del JWT; la firma la valida el backend). */
export async function getUserId(): Promise<string | undefined> {
  const token = await getToken();
  try {
    return token && JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8")).sub;
  } catch {
    return undefined;
  }
}

export async function apiFetch<T = unknown>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { json, auth = true, headers: extraHeaders, ...init } = options;

  const baseUrl = process.env.API_URL;
  if (!baseUrl) {
    throw new Error("Falta la variable API_URL en .env.local (por ejemplo http://localhost:5012)");
  }

  const headers = new Headers(extraHeaders);
  headers.set("Accept", "application/json");

  if (json !== undefined) {
    headers.set("Content-Type", "application/json");
    init.body = JSON.stringify(json);
  }

  if (auth) {
    const token = await getToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  const url = `${baseUrl.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;

  let response: Response;
  try {
    response = await fetch(url, { ...init, headers });
  } catch {
    throw new ApiError("No se pudo conectar con el servidor. Probá de nuevo en unos minutos.", 0);
  }

  if (!response.ok) {
    throw await toApiError(response);
  }

  // 204 No Content 
  if (response.status === 204) return undefined as T;

  const contentType = response.headers.get("content-type") ?? "";
  return (contentType.includes("json") ? await response.json() : await response.text()) as T;
}

/** Arma un ApiError a partir de la respuesta del backend (ProblemDetails de ASP.NET o texto). */
async function toApiError(response: Response): Promise<ApiError> {
  const fallback: Record<number, string> = {
    400: "Revisá los datos ingresados.",
    401: "Tu sesión expiró. Volvé a iniciar sesión.",
    403: "No tenés permiso para hacer esto.",
    404: "No encontramos lo que buscabas.",
    409: "Ese dato ya existe.",
  };
  let message = fallback[response.status] ?? "Ocurrió un error en el servidor.";
  let fieldErrors: Record<string, string[]> = {};

  try {
    const text = await response.text();
    if (text) {
      try {
        const data = JSON.parse(text);
        // ProblemDetails: { title, detail, errors: { Campo: ["mensaje"] } }
        if (typeof data?.detail === "string") message = data.detail;
        else if (typeof data?.message === "string") message = data.message;
        else if (typeof data?.title === "string" && !data?.errors) message = data.title;
        if (data?.errors && typeof data.errors === "object") fieldErrors = data.errors;
      } catch {
        // El backend respondió texto plano
        if (text.length < 300) message = text;
      }
    }
  } catch {
    // Sin cuerpo legible: queda el mensaje genérico
  }

  return new ApiError(message, response.status, fieldErrors);
}
