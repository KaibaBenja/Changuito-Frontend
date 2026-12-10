"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { useFormStatus } from "react-dom";
import { logoutAction } from "@/app/actions/logout";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useUser } from "@/components/providers/UserProvider";

const links = [
  { href: "/listas", label: "Mis listas" },
  { href: "/listas/nueva", label: "Crear lista" },
  { href: "/productos", label: "Productos" },
  { href: "/mapa", label: "Mapa" },
  { href: "/sugerencias", label: "Sugerencias" },
  { href: "/mi-cuenta", label: "Mi cuenta" },
];

export default function Navbar() {
  const pathname = usePathname();

  // En login y registro no mostramos la navegación (igual que en el prototipo); /admin tiene la suya
  if (pathname.startsWith("/admin")) return null;
  // Sin barra en login y registro, pero con el botón para cambiar de tema
  if (pathname === "/login" || pathname === "/register") {
    return <ThemeToggle className="absolute right-3 top-3 border border-borde dark:border-noche-borde bg-white dark:bg-superficie hover:bg-crema! dark:hover:bg-elevado!" />;
  }

  return (
    <header className="bg-verde text-crema">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <Link href="/listas" className="flex items-center gap-2">
          <CartIcon />
          <span className="font-titulo text-xl font-extrabold">Changuito</span>
        </Link>

        <div className="flex flex-wrap items-center gap-1">
          {/* En pantallas chicas los enlaces, el usuario y "Cerrar sesión" se acomodan juntos */}
          <nav aria-label="Principal" className="contents sm:flex sm:flex-wrap sm:gap-1">
            {links.map((link) => {
              const active = pathname === link.href || (link.href === "/productos" && pathname.startsWith("/productos/"));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-11 items-center whitespace-nowrap rounded-lg px-3 text-sm transition-colors ${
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

          <Suspense fallback={null}>
            <UserBadge />
          </Suspense>

          <ThemeToggle />

          <form action={logoutAction}>
            <LogoutButton />
          </form>
        </div>
      </div>
    </header>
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