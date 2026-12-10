import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { ApiError, apiFetch, getToken } from "./api";

// Datos del usuario según UserResponseDto del backend (sin la contraseña)
export type CurrentUser = {
  id: string;
  name: string;
  lastName: string;
  email: string;
  role: "Admin" | "User";
  createdAt?: string;
};

type UserResponse = Omit<CurrentUser, "role"> & {
  role?: { nameRol?: string | number } | string | number;
  roleName?: string;
};

// UserRole del backend: Admin = 1, User = 2 (puede venir como texto o como número)
function toRole(user: UserResponse): CurrentUser["role"] {
  const raw = typeof user.role === "object" && user.role !== null ? user.role.nameRol : (user.role ?? user.roleName);
  return raw === 1 || String(raw).toLowerCase() === "admin" ? "Admin" : "User";
}

/** Extrae el ID de usuario (claim `sub`) del JWT. La firma la valida el backend en cada pedido. */
function getTokenUserId(token: string): string | undefined {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
    return typeof payload.sub === "string" && payload.sub ? payload.sub : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Usuario con la sesión iniciada (GET /api/users/{id} usando el claim `sub` del JWT).
 * Se pide una sola vez por request aunque varios componentes lo usen.
 * Si el backend rechaza el token, cierra la sesión y manda al login.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser> => {
  // Primero la cookie: hace que la página se arme en cada request y no en el build
  const token = await getToken();
  if (!token) redirect("/login");

  const userId = getTokenUserId(token);
  if (!userId) redirect("/salir");

  try {
    const user = await apiFetch<UserResponse>(`/api/users/${userId}`);
    return {
      id: user.id,
      name: user.name,
      lastName: user.lastName,
      email: user.email,
      role: toRole(user),
      createdAt: user.createdAt,
    };
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403 || error.status === 404)) {
      redirect("/salir");
    }
    throw error;
  }
});

/**
 * Igual que getCurrentUser, pero devuelve null si no hay sesión o si falla,
 * en vez de redirigir. Lo usa el estado global (UserProvider) en el layout.
 */
export const getOptionalUser = cache(async (): Promise<CurrentUser | null> => {
  if (!(await getToken())) return null;
  try {
    return await getCurrentUser();
  } catch {
    return null;
  }
});
