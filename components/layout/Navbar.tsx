"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { useFormStatus } from "react-dom";
import { logoutAction } from "@/app/actions/logout";
import { useUser } from "@/components/providers/UserProvider";

const privateLinks = [
  { href: "/", label: "Inicio" },
  { href: "/comparar", label: "Comparar" },
  { href: "/listas", label: "Mis listas" },
  { href: "/mapa", label: "Mapa" },
  { href: "/mi-cuenta", label: "Mi cuenta" },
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
  const baseLinks = user ? privateLinks : publicLinks;
  // Solo los administradores ven el acceso al panel (el backend valida el rol igual)
  const links = user?.role === "Admin" ? [...baseLinks, { href: "/admin", label: "Panel admin" }] : baseLinks;

  return (
    <div className="flex flex-wrap items-center gap-1">
      <nav aria-label="Principal" className="flex flex-wrap gap-1">
        {links.map((link) => {
          const active = link.href === "/admin" ? pathname.startsWith("/admin") : pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`flex h-11 items-center rounded-lg px-3 text-sm transition-colors ${
                active
                  ? "bg-crema font-bold text-verde"
                  : "font-medium text-crema hover:bg-white/10"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>

      {user ? (
        <>
          <UserBadge />
          <form action={logoutAction}>
            <LogoutButton />
          </form>
        </>
      ) : (
        <div className="ml-1 flex items-center gap-2">
          <Link href="/login"
            className="flex h-11 items-center rounded-lg border border-crema/40 px-3 text-sm font-medium text-crema transition-colors hover:bg-white/10">
            Iniciar sesión
          </Link>
          <Link href="/register"
            className="flex h-11 items-center rounded-lg bg-mostaza px-3.5 text-sm font-bold text-verde-oscuro transition-colors hover:bg-crema">
            Registrarse
          </Link>
        </div>
      )}
    </div>
  );
}

function UserBadge() {
  const user = useUser();
  if (!user) return null;
  const initials = `${user.name.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  return (
    <Link href="/mi-cuenta" title={`${user.name} ${user.lastName}`}
      className="ml-1 flex h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium text-crema hover:bg-white/10">
      <span aria-hidden="true"
        className="grid size-8 place-items-center rounded-full bg-mostaza text-xs font-extrabold text-verde">
        {initials}
      </span>
      <span className="hidden sm:inline">Hola, {user.name}</span>
      <span className="sr-only sm:hidden">Cuenta de {user.name}</span>
    </Link>
  );
}

function LogoutButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}
      className="flex h-11 items-center gap-2 rounded-lg border border-crema/40 px-3 text-sm font-medium text-crema transition-colors hover:bg-white/10 disabled:cursor-wait disabled:opacity-70">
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