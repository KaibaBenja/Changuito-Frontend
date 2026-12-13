"use client";

import Link from "next/link";
import { Suspense, useId, useRef } from "react";
import { usePathname } from "next/navigation";
import { AccountMenuItems, initialsOf, useMenuState } from "@/components/layout/AccountMenu";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useUser } from "@/components/providers/UserProvider";

export const privateLinks = [
  { href: "/", label: "Inicio" },
  { href: "/comparar", label: "Comparar" },
  { href: "/listas", label: "Mis listas" },
  { href: "/mapa", label: "Mapa" },
];

export const publicLinks = [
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
      <nav aria-label="Principal" className="hidden flex-wrap gap-1 md:flex">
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
        <div className="ml-1 hidden items-center gap-2 md:flex">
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
  const { open, toggle } = useMenuState(pathname, containerRef);

  if (!user) return null;

  return (
    <div ref={containerRef} className="relative ml-1 hidden md:block">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={menuId}
        title={`${user.name} ${user.lastName}`}
        onClick={toggle}
        className="flex h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium text-crema hover:bg-white/10">
        <span aria-hidden="true"
          className="grid size-8 place-items-center rounded-full bg-mostaza text-xs font-extrabold text-verde">
          {initialsOf(user)}
        </span>
        <span>Hola, {user.name}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
          className={`transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div id={menuId} role="menu" aria-label="Cuenta"
          className="absolute right-0 top-full z-50 mt-2 w-60 rounded-xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-1.5 shadow-xl">
          <AccountMenuItems user={user} pathname={pathname} />
        </div>
      )}
    </div>
  );
}

export function CartIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#E7B466" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="20" r="1.5" />
      <circle cx="18" cy="20" r="1.5" />
      <path d="M2 3h3l2.7 12.3a1 1 0 0 0 1 .7h9.6a1 1 0 0 0 1-.8L21 7H6" />
    </svg>
  );
}