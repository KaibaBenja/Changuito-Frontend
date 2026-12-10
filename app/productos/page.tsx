import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductsView } from "@/components/productos/ProductsView";
import { bestPrices } from "@/lib/catalogo";
import { getCategories } from "@/lib/catalogo.server";
import { getProducts } from "@/lib/catalogo.server";
import { getPrices } from "@/lib/catalogo.server";

export const metadata: Metadata = { title: "Productos · Changuito" };

export default function ProductosPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1160px] flex-col gap-6 px-6 pb-12 pt-8">
      <div className="appear flex flex-col gap-1">
        <p className="text-sm font-semibold text-naranja-texto dark:text-naranja-claro">Catálogo</p>
        <h1 className="font-titulo text-[32px] font-extrabold leading-tight">Productos</h1>
        <p className="max-w-xl text-texto-suave dark:text-noche-suave">Buscá un producto y mirá en qué comercio está más barato.</p>
      </div>
      <Suspense fallback={<ProductsSkeleton />}>
        <Products />
      </Suspense>
    </main>
  );
}

async function Products() {
  const [products, categories, prices] = await Promise.all([getProducts(), getCategories(), getPrices()]);
  const best = bestPrices(prices);
  const retailCounts: Record<string, number> = {};
  for (const price of prices) retailCounts[price.productId] = (retailCounts[price.productId] ?? 0) + 1;

  return <ProductsView products={products} categories={categories} best={best} retailCounts={retailCounts} />;
}

function ProductsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando los productos" className="flex animate-pulse flex-col gap-6">
      <span className="h-12 w-full max-w-[480px] rounded-xl bg-white/70 dark:bg-white/10" />
      <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">
        {Array.from({ length: 8 }, (_, i) => <span key={i} className="h-40 rounded-2xl bg-white/70 dark:bg-white/10" />)}
      </div>
    </div>
  );
}
