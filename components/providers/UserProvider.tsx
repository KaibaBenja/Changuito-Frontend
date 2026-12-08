"use client";

import { createContext, use, type ReactNode } from "react";
import type { CurrentUser } from "@/lib/user";

const UserContext = createContext<Promise<CurrentUser | null> | null>(null);

/** Comparte el usuario con la sesión iniciada con toda la app. */
export function UserProvider({
  userPromise,
  children,
}: {
  userPromise: Promise<CurrentUser | null>;
  children: ReactNode;
}) {
  return <UserContext value={userPromise}>{children}</UserContext>;
}

/**
 * Devuelve el usuario con la sesión iniciada, o null si no hay sesión.
 * Usalo dentro de un <Suspense>: mientras llega el usuario se muestra el fallback.
 */
export function useUser(): CurrentUser | null {
  const userPromise = use(UserContext);
  if (!userPromise) throw new Error("useUser tiene que usarse dentro de un UserProvider");
  return use(userPromise);
}
