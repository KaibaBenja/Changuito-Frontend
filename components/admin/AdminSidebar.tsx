"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useSuggestions } from "@/hooks/useSuggestions";
import { SUGGESTION_STATUS } from "@/lib/sugerencias";

export function AdminSidebar() {
  const pathname = usePathname();
  const pending = useSuggestions()?.filter((s) => s.status === SUGGESTION_STATUS.pending).length ?? 0;
  const links = [
    { href: "/admin/productos", label: "Productos", badge: 0 },
    { href: "/admin/supermercados", label: "Supermercados", badge: 0 },
    { href: "/admin/precios", label: "Precios", badge: 0 },
    { href: "/admin/reportes", label: "Reportes", badge: pending },
  ];

  return (
    <aside className="flex shrink-0 flex-wrap items-center gap-2 bg-texto dark:bg-sombra px-4 py-3 text-crema md:w-60 md:flex-col md:items-stretch md:py-6">
      <p className="flex items-center gap-2 font-titulo text-xl font-extrabold md:mb-3 md:px-2">
        Changuito
        <span className="rounded-md bg-mostaza px-1.5 py-0.5 font-sans text-[11px] font-bold uppercase text-[#3A2A08]">Admin</span>
      </p>
      <nav aria-label="Administración" className="flex flex-wrap gap-1 md:flex-col">
        {links.map((link) => {
          const active = pathname === link.href;
          return (
            <Link key={link.href} href={link.href} aria-current={active ? "page" : undefined}
              className={`flex h-11 items-center justify-between gap-3 rounded-lg px-3 text-sm ${
                active ? "bg-verde font-bold text-white" : "font-medium hover:bg-white/10"}`}>
              {link.label}
              {link.badge > 0 && (
                <span className="rounded-full bg-naranja px-2 text-xs font-bold text-texto dark:text-noche-texto">
                  {link.badge}<span className="sr-only"> pendientes</span>
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="ml-auto flex items-center gap-2 md:ml-0 md:mt-3 md:justify-between">
        <Link href="/listas" className="text-sm text-mostaza hover:underline md:px-3">← Volver a la app</Link>
        <ThemeToggle />
      </div>
    </aside>
  );
}
