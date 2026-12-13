import { Suspense } from "react";
import type { Metadata } from "next";
import { searchProducts } from "@/lib/catalogo.server";
import { getRetails } from "@/lib/comercios.server";

export const metadata: Metadata = {
  title: "Comparar precios · Changuito",
  description: "Armá tu lista y compará precios entre supermercados de Corrientes",
};

import ComparatorSection from "./ComparatorSection";

export default async function CompararPublicoPage() {
  const [catalog, retails] = await Promise.all([
    searchProducts({ limit: 40, offset: 0 }),
    getRetails(),
  ]);

  const categories: unknown[] = []; // categorías se obtienen del GuestComparatorView internamente

  return (
    <main className="mx-auto flex w-full max-w-[1160px] flex-col gap-6 px-6 pb-12 pt-8">
      <Suspense fallback={<ComparatorSkeleton />}>
        <ComparatorSection
          initialProducts={catalog.items}
          totalProducts={catalog.total}
          categories={categories}
          retails={retails}
        />
      </Suspense>
    </main>
  );
}

function ComparatorSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando comparador" className="flex animate-pulse flex-col gap-6">
      <div className="flex flex-col gap-2">
        <span className="h-4 w-44 rounded bg-white/70 dark:bg-superficie/70" />
        <span className="h-9 w-80 rounded bg-white/70 dark:bg-superficie/70" />
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          <span className="h-52 rounded-2xl bg-white/70 dark:bg-superficie/70" />
          <span className="h-72 rounded-2xl bg-white/70 dark:bg-superficie/70" />
        </div>
        <span className="h-[520px] rounded-2xl bg-white/70 dark:bg-superficie/70" />
      </div>
    </div>
  );
}
