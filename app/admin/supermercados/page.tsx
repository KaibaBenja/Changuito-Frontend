import { Suspense } from "react";
import type { Metadata } from "next";
import { RetailsAdmin } from "@/components/admin/RetailsAdmin";
import { getRetails } from "@/lib/comercios.server";

export const metadata: Metadata = { title: "Supermercados · Administración · Changuito" };

export default function AdminSupermercadosPage() {
  return (
    <Suspense fallback={<span aria-busy="true" aria-label="Cargando los supermercados" className="h-96 animate-pulse rounded-2xl bg-white/70 dark:bg-white/10" />}>
      <Retails />
    </Suspense>
  );
}

async function Retails() {
  return <RetailsAdmin retails={await getRetails()} />;
}
