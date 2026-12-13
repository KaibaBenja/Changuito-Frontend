"use client";

import Link from "next/link";
import { useEffect, useState, type RefObject } from "react";
import { useFormStatus } from "react-dom";
import { logoutAction } from "@/app/actions/logout";
import type { useUser } from "@/components/providers/UserProvider";

type User = NonNullable<ReturnType<typeof useUser>>;

/** Iniciales del usuario para el avatar ("Benjamín Sánchez" → "BS"). */
export function initialsOf(user: User) {
  return `${user.name.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
}

/**
 * Estado de apertura de un menú: se cierra al tocar afuera de `containerRef`, con Escape
 * y al navegar a otra página (se guarda en qué ruta se abrió).
 */
export function useMenuState(pathname: string, containerRef: RefObject<HTMLElement | null>) {
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const close = () => setOpenAt(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpenAt(null);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpenAt(null);
      containerRef.current?.querySelector<HTMLButtonElement>("button[aria-haspopup]")?.focus();
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, containerRef]);

  return { open, toggle: () => setOpenAt(open ? null : pathname), close };
}

/** Contenido del menú de cuenta: datos del usuario, Mi cuenta, Mis reportes, Panel admin y Cerrar sesión. */
export function AccountMenuItems({ user, pathname, showAdminLink = true }: { user: User; pathname: string; showAdminLink?: boolean }) {
  const itemClass =
    "flex h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-texto dark:text-noche-texto hover:bg-crema dark:hover:bg-elevado";

  return (
    <>
      <div className="border-b border-borde dark:border-noche-borde px-3 pb-2.5 pt-2">
        <p className="truncate text-sm font-bold text-texto dark:text-noche-texto">{user.name} {user.lastName}</p>
        <p className="truncate text-xs text-texto-suave dark:text-noche-suave">{user.email}</p>
      </div>
      <div className="pt-1.5">
        <Link href="/mi-cuenta" role="menuitem" aria-current={pathname === "/mi-cuenta" ? "page" : undefined}
          className={itemClass}>
          <UserIcon />
          Mi cuenta
        </Link>
        <Link href="/mis-reportes" role="menuitem" aria-current={pathname === "/mis-reportes" ? "page" : undefined}
          className={itemClass}>
          <FlagIcon />
          Mis reportes
        </Link>
        {showAdminLink && user.role === "Admin" && (
          <Link href="/admin" role="menuitem" className={itemClass}>
            <ShieldIcon />
            Panel admin
          </Link>
        )}
        <form action={logoutAction}>
          <LogoutButton className={itemClass} />
        </form>
      </div>
    </>
  );
}

function LogoutButton({ className }: { className: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" role="menuitem" disabled={pending}
      className={`${className} disabled:cursor-wait disabled:opacity-70`}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <path d="m16 17 5-5-5-5" />
        <path d="M21 12H9" />
      </svg>
      {pending ? "Saliendo…" : "Cerrar sesión"}
    </button>
  );
}

export function UserIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  );
}

function FlagIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 21V4" />
      <path d="M4 4h13l-2.5 4L17 12H4" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3 4 6v6c0 5 3.4 8.4 8 9 4.6-.6 8-4 8-9V6l-8-3z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}
