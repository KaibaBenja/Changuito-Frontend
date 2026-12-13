"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** No muestra a sus hijos dentro del panel de administración (tiene su propio diseño). */
export function HideOnAdmin({ children }: { children: ReactNode }) {
  return usePathname().startsWith("/admin") ? null : children;
}
