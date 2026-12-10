import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListDetailView } from "@/components/listas/ListDetailView";
import { getCategories } from "@/lib/catalogo";
import { getProducts } from "@/lib/productos";
import { getPrices } from "@/lib/precios";
import { getRetails } from "@/lib/sucursales";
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
  const [list, products, categories, prices, retails] = await Promise.all([
    getListById(id), getProducts(), getCategories(), getPrices(), getRetails(),
  ]);
  if (!list) notFound();
  const items = list.items.filter((i) => products.some((p) => p.id === i.productId));
  return <ListDetailView initialList={{ ...list, items }} products={products} categories={categories} prices={prices} retails={retails} />;
}

function DetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando la lista" className="flex animate-pulse flex-col gap-6">
      <div className="flex flex-col gap-2">
        <span className="h-4 w-24 rounded bg-white/70 dark:bg-white/10" />
        <span className="h-9 w-72 rounded bg-white/70 dark:bg-white/10" />
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.65fr_1fr]">
        <div className="flex flex-col gap-5">
          <span className="h-56 rounded-2xl bg-white/70 dark:bg-white/10" />
          <span className="h-80 rounded-2xl bg-white/70 dark:bg-white/10" />
        </div>
        <span className="h-[540px] rounded-2xl bg-white/70 dark:bg-white/10" />
      </div>
    </div>
  );
}
