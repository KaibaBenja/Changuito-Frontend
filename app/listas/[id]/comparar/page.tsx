import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CompareView } from "@/components/comparar/CompareView";
import { getProductsByIds } from "@/lib/catalogo.server";
import { getRetails } from "@/lib/comercios.server";
import { getListComparison } from "@/lib/comparacion.server";
import { getListById } from "@/lib/listas";

export const metadata: Metadata = { title: "Comparar precios · Changuito" };

export default function CompararPage({ params }: PageProps<"/listas/[id]/comparar">) {
  return (
    <main className="mx-auto flex w-full max-w-[1160px] flex-col gap-6 px-6 pb-12 pt-8">
      <Suspense fallback={<CompareSkeleton />}>
        <Compare params={params} />
      </Suspense>
    </main>
  );
}

async function Compare({ params }: { params: PageProps<"/listas/[id]/comparar">["params"] }) {
  const { id } = await params;
  const [list, retails] = await Promise.all([
    getListById(id),
    getRetails(),
  ]);
  if (!list) notFound();
  const [comparison, products] = list.items.length > 0
    ? await Promise.all([
        getListComparison(id),
        getProductsByIds(list.items.map((item) => item.productId)),
      ])
    : [null, []];
  return <CompareView list={list} comparison={comparison} products={products} retails={retails} />;
}

function CompareSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando la comparación" className="flex animate-pulse flex-col gap-5">
      <span className="h-4 w-32 rounded bg-white/70 dark:bg-superficie/70" />
      <span className="h-9 w-80 rounded bg-white/70 dark:bg-superficie/70" />
      <span className="h-28 rounded-2xl bg-white/70 dark:bg-superficie/70" />
      {Array.from({ length: 4 }, (_, i) => <span key={i} className="h-32 rounded-2xl bg-white/70 dark:bg-superficie/70" />)}
    </div>
  );
}
