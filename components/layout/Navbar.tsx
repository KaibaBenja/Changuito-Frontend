"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/listas", label: "Mis listas" },
  { href: "/listas/nueva", label: "Crear lista" },
  { href: "/mapa", label: "Mapa" },
  { href: "/perfil", label: "Perfil" },
];

export default function Navbar() {
  const pathname = usePathname();

  // En login y registro no mostramos la navegación (igual que en el prototipo)
  if (pathname === "/login" || pathname === "/register") return null;

  return (
    <header className="bg-verde text-crema">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <Link href="/listas" className="flex items-center gap-2">
          <CartIcon />
          <span className="font-titulo text-xl font-extrabold">Changuito</span>
        </Link>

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
                    ? "bg-crema font-bold text-verde"
                    : "font-medium text-crema hover:bg-white/10"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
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