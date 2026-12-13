"use client";

import type { ReactNode } from "react";
import { Suspense } from "react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useUser } from "@/components/providers/UserProvider";

/** Encabezado de cada sección: título, acción principal (por ejemplo "+ Nuevo producto") y avatar del admin. */
export function AdminHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold uppercase tracking-[.05em] text-texto-suave dark:text-noche-suave">Panel de administración</span>
        <h1 className="font-titulo text-[28px] font-extrabold leading-tight">{title}</h1>
      </div>
      <div className="flex items-center gap-2.5">
        {action}
        <ThemeToggle className="border border-borde dark:border-noche-borde bg-white dark:bg-superficie hover:bg-crema dark:hover:bg-elevado" />
        <Suspense fallback={<span className="size-10 rounded-full bg-verde" />}>
          <AdminAvatar />
        </Suspense>
      </div>
    </div>
  );
}

function AdminAvatar() {
  const user = useUser();
  if (!user) return null;
  const initials = `${user.name.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  return (
    <span role="img" aria-label={`Administrador: ${user.name} ${user.lastName}`}
      className="grid size-10 place-items-center rounded-full bg-verde text-sm font-bold text-white">
      {initials}
    </span>
  );
}
