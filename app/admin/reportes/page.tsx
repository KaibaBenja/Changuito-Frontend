import { Suspense } from "react";
import type { Metadata } from "next";
import { ReportsTable } from "@/components/admin/ReportsTable";
import { getProducts } from "@/lib/productos";
import { getPrices } from "@/lib/precios";
import { getRetails } from "@/lib/sucursales";

export const metadata: Metadata = { title: "Reportes · Administración · Changuito" };

export default function ReportesPage() {
  return (
    <>
      <div className="appear">
        <p className="text-xs font-semibold uppercase tracking-wide text-texto-suave dark:text-noche-suave">Panel de administración</p>
        <h1 className="font-titulo text-[32px] font-extrabold leading-tight">Gestión de reportes</h1>
      </div>
      <Suspense fallback={<span aria-busy="true" aria-label="Cargando los reportes" className="h-72 animate-pulse rounded-2xl bg-white/70 dark:bg-white/10" />}>
        <Reports />
      </Suspense>
    </>
  );
}

async function Reports() {
  const [products, prices, retails] = await Promise.all([getProducts(), getPrices(), getRetails()]);
  return <ReportsTable products={products} prices={prices} retails={retails} />;
}
