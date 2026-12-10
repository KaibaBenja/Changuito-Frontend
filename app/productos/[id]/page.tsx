import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OfferList } from "@/components/productos/OfferList";
import { ArrowLeftIcon } from "@/components/ui/Icons";
import { ProductThumb } from "@/components/ui/ProductThumb";
import { getCategories } from "@/lib/catalogo.server";
import { getProducts } from "@/lib/catalogo.server";
import { getPrices } from "@/lib/catalogo.server";
import { getRetails } from "@/lib/comercios.server";
import { formatPrice, plural } from "@/lib/format";

export const metadata: Metadata = { title: "Producto · Changuito" };

export default function ProductoPage({ params }: PageProps<"/productos/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-[860px] flex-col gap-5 px-6 pb-12 pt-8">
      <Link href="/productos" className="flex w-fit items-center gap-1.5 text-sm font-medium text-texto-suave dark:text-noche-suave hover:text-verde dark:hover:text-menta">
        <ArrowLeftIcon size={16} /> Volver a productos
      </Link>
      <Suspense fallback={<ProductSkeleton />}>
        <Product params={params} />
      </Suspense>
    </main>
  );
}

async function Product({ params }: { params: PageProps<"/productos/[id]">["params"] }) {
  const { id } = await params;
  const [products, categories, prices, retails] = await Promise.all([
    getProducts(), getCategories(), getPrices(), getRetails(),
  ]);
  const product = products.find((p) => p.id === id);
  if (!product) notFound();

  const retailById = new Map(retails.map((r) => [r.id, r]));
  const offers = prices
    .flatMap((price) => {
      const retail = price.productId === product.id ? retailById.get(price.retailId) : undefined;
      return retail ? [{ price, retail }] : [];
    })
    .sort((a, b) => a.price.value - b.price.value);
  const missing = retails.filter((r) => !offers.some((o) => o.retail.id === r.id));
  const cheapest = offers[0]?.price.value;
  const category = categories.find((c) => c.id === product.categoryId);

  return (
    <>
      <section className="appear flex flex-wrap items-center gap-4 rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-5">
        <ProductThumb product={product} />
        <div className="min-w-0 flex-1">
          <h1 className="font-titulo text-2xl font-extrabold leading-tight">{product.name}</h1>
          <p className="text-sm text-texto-suave dark:text-noche-suave">
            {product.brand} · {product.unitOfMeasurement}{category ? ` · ${category.name}` : ""}
          </p>
          {product.description && <p className="mt-1 text-sm">{product.description}</p>}
        </div>
        {cheapest !== undefined && (
          <p className="w-full text-xs text-texto-suave dark:text-noche-suave sm:w-auto sm:text-right">
            Mejor precio
            <span className="block font-titulo text-[28px] font-extrabold tabular-nums text-verde dark:text-menta">{formatPrice(cheapest)}</span>
          </p>
        )}
      </section>

      <section aria-labelledby="precios-titulo" className="appear rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-5 [animation-delay:60ms]">
        <h2 id="precios-titulo" className="font-titulo text-lg font-extrabold">Precios por comercio</h2>
        <p className="text-sm text-texto-suave dark:text-noche-suave">
          {offers.length > 0 ? `${plural(offers.length, "comercio", "comercios")}, del más barato al más caro` : "Todavía no hay precios para este producto"}
        </p>
        <OfferList product={product} offers={offers} missing={missing} />
      </section>
    </>
  );
}

function ProductSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando el producto" className="flex animate-pulse flex-col gap-5">
      <span className="h-28 rounded-2xl bg-white/70 dark:bg-white/10" />
      <span className="h-96 rounded-2xl bg-white/70 dark:bg-white/10" />
    </div>
  );
}
