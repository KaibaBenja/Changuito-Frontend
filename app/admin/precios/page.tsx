import { Suspense } from "react";
import type { Metadata } from "next";
import { PricesAdmin } from "@/components/admin/PricesAdmin";
import { readChanges } from "@/lib/demo-store";
import { getPrices, PRICE_DRAFTS_COOKIE, type PriceDraft } from "@/lib/precios";
import { getProducts } from "@/lib/productos";
import { getRetails } from "@/lib/sucursales";

export const metadata: Metadata = { title: "Precios · Administración · Changuito" };

export default function AdminPreciosPage() {
  return (
    <Suspense fallback={<span aria-busy="true" aria-label="Cargando los precios" className="h-96 animate-pulse rounded-2xl bg-white/70 dark:bg-white/10" />}>
      <Prices />
    </Suspense>
  );
}

async function Prices() {
  const [products, retails, prices, drafts] = await Promise.all([
    getProducts(), getRetails(), getPrices(), readChanges<PriceDraft>(PRICE_DRAFTS_COOKIE),
  ]);
  const productName = new Map(products.map((p) => [p.id, p.name]));
  const retailName = new Map(retails.map((r) => [r.id, r.name]));
  const rows = prices.map((price) => ({
    id: price.id,
    product: productName.get(price.productId) ?? "",
    retail: retailName.get(price.retailId) ?? "",
    value: price.value,
    draft: drafts.saved[price.id]?.value ?? null,
  }));
  return <PricesAdmin rows={rows} />;
}
