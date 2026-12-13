import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListDetailView } from "@/components/listas/ListDetailView";
import { getCategories, getCustomCategories, getProductsByIds, searchProducts } from "@/lib/catalogo.server";
import { getRetails } from "@/lib/comercios.server";
import { getListComparison } from "@/lib/comparacion.server";
import { getListById } from "@/lib/listas";

export const metadata: Metadata = { title: "Editar lista · Changuito" };

export default function ListaPage({ params }: PageProps<"/listas/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-[1160px] flex-col gap-6 px-6 pb-12 pt-8">
      <Suspense fallback={<DetailSkeleton />}>
        <Detail params={params} />
      </Suspense>
    </main>
  );
}

async function Detail({ params }: { params: PageProps<"/listas/[id]">["params"] }) {
  const { id } = await params;
  const [list, catalog, categories, retails, customCategories] = await Promise.all([
    getListById(id),
    searchProducts({ limit: 40, offset: 0 }),
    getCategories(),
    getRetails(),
    getCustomCategories(),
  ]);
  if (!list) notFound();
  const [comparison, listProducts] = list.items.length > 0
    ? await Promise.all([
        getListComparison(id),
        getProductsByIds(list.items.map((item) => item.productId)),
      ])
    : [null, []];
  return (
    <ListDetailView
      initialList={list}
      initialComparison={comparison}
      listProducts={listProducts}
      initialProducts={catalog.items}
      totalProducts={catalog.total}
      categories={categories}
      retails={retails}
      initialCustomCategories={customCategories}
    />
  );
}

function DetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando la lista" className="flex animate-pulse flex-col gap-6">
      <div className="flex flex-col gap-2">
        <span className="h-4 w-24 rounded bg-white/70 dark:bg-superficie/70" />
        <span className="h-9 w-72 rounded bg-white/70 dark:bg-superficie/70" />
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          <span className="h-56 rounded-2xl bg-white/70 dark:bg-superficie/70" />
          <span className="h-80 rounded-2xl bg-white/70 dark:bg-superficie/70" />
        </div>
        <span className="h-[540px] rounded-2xl bg-white/70 dark:bg-superficie/70" />
      </div>
    </div>
  );
}
