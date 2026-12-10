import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductsAdmin } from "@/components/admin/ProductsAdmin";
import { getCategories } from "@/lib/catalogo.server";
import { getPrices } from "@/lib/catalogo.server";
import { getProducts } from "@/lib/catalogo.server";

export const metadata: Metadata = { title: "Productos · Administración · Changuito" };

export default function AdminProductosPage() {
  return (
    <Suspense fallback={<span aria-busy="true" aria-label="Cargando los productos" className="h-96 animate-pulse rounded-2xl bg-white/70 dark:bg-white/10" />}>
      <Products />
    </Suspense>
  );
}

async function Products() {
  const [products, categories, prices] = await Promise.all([getProducts(), getCategories(), getPrices()]);
  const retailCounts: Record<string, number> = {};
  for (const price of prices) retailCounts[price.productId] = (retailCounts[price.productId] ?? 0) + 1;
  return <ProductsAdmin products={products} categories={categories} retailCounts={retailCounts} />;
}
