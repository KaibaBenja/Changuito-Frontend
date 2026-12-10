import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CompareView } from "@/components/comparar/CompareView";
import { getPrices, getProducts } from "@/lib/catalogo.server";
import { getRetails } from "@/lib/comercios.server";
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
  const [list, products, prices, retails] = await Promise.all([getListById(id), getProducts(), getPrices(), getRetails()]);
  if (!list) notFound();
  // Productos que ya no están en el catálogo no se muestran
  const items = list.items.filter((i) => products.some((p) => p.id === i.productId));
  return <CompareView list={{ ...list, items }} products={products} prices={prices} retails={retails} />;
}

function CompareSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando la comparación" className="flex animate-pulse flex-col gap-5">
      <span className="h-4 w-32 rounded bg-white/70 dark:bg-white/10" />
      <span className="h-9 w-80 rounded bg-white/70 dark:bg-white/10" />
      <span className="h-28 rounded-2xl bg-white/70 dark:bg-white/10" />
      {Array.from({ length: 4 }, (_, i) => <span key={i} className="h-32 rounded-2xl bg-white/70 dark:bg-white/10" />)}
    </div>
  );
}
