"use client";

import Link from "next/link";
import { Suspense, useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useFormStatus } from "react-dom";
import { logoutAction } from "@/app/actions/logout";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useUser } from "@/components/providers/UserProvider";

const privateLinks = [
  { href: "/", label: "Inicio" },
  { href: "/comparar", label: "Comparar" },
  { href: "/listas", label: "Mis listas" },
  { href: "/mapa", label: "Mapa" },
];

const publicLinks = [
  { href: "/", label: "Inicio" },
  { href: "/comparar", label: "Comparar" },
  { href: "/mapa", label: "Mapa" },
];

export default function Navbar() {
  const pathname = usePathname();

  // En login y registro no mostramos la navegación (igual que en el prototipo).
  // El panel de administración tiene su propia barra lateral.
  if (pathname === "/login" || pathname === "/register" || pathname.startsWith("/admin")) return null;

  return (
    <header className="bg-verde text-crema">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <CartIcon />
          <span className="font-titulo text-xl font-extrabold">Changuito</span>
        </Link>

        <Suspense fallback={<div className="h-11" />}>
          <NavActions pathname={pathname} />
        </Suspense>
      </div>
    </header>
  );
}

function NavActions({ pathname }: { pathname: string }) {
  const user = useUser();
  const links = user ? privateLinks : publicLinks;

  return (
    <div className="flex flex-wrap items-center gap-1">
      <nav aria-label="Principal" className="flex flex-wrap gap-1">
        {links.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`flex h-11 items-center rounded-lg px-3 text-sm transition-colors ${
                active
                  ? "bg-crema dark:bg-elevado font-bold text-verde dark:text-menta"
                  : "font-medium text-crema hover:bg-white/10"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>

      <ThemeToggle className="hover:bg-white/10" />

      {user ? (
        <UserMenu pathname={pathname} />
      ) : (
        <div className="ml-1 flex items-center gap-2">
          <Link href="/login"
            className="flex h-11 items-center rounded-lg border border-crema/40 px-3 text-sm font-medium text-crema transition-colors hover:bg-white/10">
            Iniciar sesión
          </Link>
          <Link href="/register"
            className="flex h-11 items-center rounded-lg bg-mostaza px-3.5 text-sm font-bold text-verde-oscuro transition-colors hover:bg-crema dark:hover:bg-elevado">
            Registrarse
          </Link>
        </div>
      )}
    </div>
  );
}

function UserMenu({ pathname }: { pathname: string }) {
  const user = useUser();
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  // Guardamos en qué página se abrió: al navegar a otra, el menú se cierra solo
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;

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
  }, [open]);

  if (!user) return null;
  const initials = `${user.name.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  const isAdmin = user.role === "Admin";
  const itemClass =
    "flex h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-texto dark:text-noche-texto hover:bg-crema dark:hover:bg-elevado";

  return (
    <div ref={containerRef} className="relative ml-1">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={menuId}
        title={`${user.name} ${user.lastName}`}
        onClick={() => setOpenAt(open ? null : pathname)}
        className="flex h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium text-crema hover:bg-white/10">
        <span aria-hidden="true"
          className="grid size-8 place-items-center rounded-full bg-mostaza text-xs font-extrabold text-verde">
          {initials}
        </span>
        <span className="hidden sm:inline">Hola, {user.name}</span>
        <span className="sr-only sm:hidden">Menú de {user.name}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
          className={`transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div id={menuId} role="menu" aria-label="Cuenta"
          className="absolute right-0 top-full z-50 mt-2 w-60 rounded-xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-1.5 shadow-xl">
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
            {isAdmin && (
              <Link href="/admin" role="menuitem" className={itemClass}>
                <ShieldIcon />
                Panel admin
              </Link>
            )}
            <form action={logoutAction}>
              <LogoutButton className={itemClass} />
            </form>
          </div>
        </div>
      )}
    </div>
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

function UserIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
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

function CartIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#E7B466" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="20" r="1.5" />
      <circle cx="18" cy="20" r="1.5" />
      <path d="M2 3h3l2.7 12.3a1 1 0 0 0 1 .7h9.6a1 1 0 0 0 1-.8L21 7H6" />
    </svg>
  );
}