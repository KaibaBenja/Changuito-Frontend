import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, MapPinIcon } from "@/components/ui/Icons";
import { ProductThumb } from "@/components/ui/ProductThumb";
import { getCategories, getPrices, getProducts } from "@/lib/catalogo";
import { getRetails, retailAddress } from "@/lib/comercios";
import { formatDate, formatPrice, plural } from "@/lib/format";

export const metadata: Metadata = { title: "Producto · Changuito" };

export default function ProductoPage({ params }: PageProps<"/productos/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-[860px] flex-col gap-5 px-6 pb-12 pt-8">
      <Link href="/productos" className="flex w-fit items-center gap-1.5 text-sm font-medium text-texto-suave hover:text-verde">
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
      <section className="appear flex flex-wrap items-center gap-4 rounded-2xl border border-borde bg-white p-5">
        <ProductThumb product={product} />
        <div className="min-w-0 flex-1">
          <h1 className="font-titulo text-2xl font-extrabold leading-tight">{product.name}</h1>
          <p className="text-sm text-texto-suave">
            {product.brand} · {product.unitOfMeasurement}{category ? ` · ${category.name}` : ""}
          </p>
          {product.description && <p className="mt-1 text-sm">{product.description}</p>}
        </div>
        {cheapest !== undefined && (
          <p className="w-full text-xs text-texto-suave sm:w-auto sm:text-right">
            Mejor precio
            <span className="block font-titulo text-[28px] font-extrabold tabular-nums text-verde">{formatPrice(cheapest)}</span>
          </p>
        )}
      </section>

      <section aria-labelledby="precios-titulo" className="appear rounded-2xl border border-borde bg-white p-5 [animation-delay:60ms]">
        <h2 id="precios-titulo" className="font-titulo text-lg font-extrabold">Precios por comercio</h2>
        <p className="text-sm text-texto-suave">
          {offers.length > 0 ? `${plural(offers.length, "comercio", "comercios")}, del más barato al más caro` : "Todavía no hay precios para este producto"}
        </p>
        <ul className="mt-3 flex flex-col divide-y divide-borde">
          {offers.map(({ price, retail }) => (
            <li key={price.id} className="flex items-start justify-between gap-3 py-3.5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/comercios/${retail.id}`} className="font-bold hover:text-verde hover:underline">{retail.name}</Link>
                  {price.value === cheapest && <span className="rounded-md bg-verde px-2 py-0.5 text-[11px] font-bold text-white">Más barato</span>}
                </div>
                <p className="mt-0.5 flex items-center gap-1 text-[13px] text-texto-suave">
                  <MapPinIcon size={14} className="shrink-0" /> {retailAddress(retail)} · {retail.zone}
                </p>
                <p className="mt-1 text-xs text-texto-suave">
                  {price.source} · <span suppressHydrationWarning>actualizado {formatDate(price.lastModifiedAt)}</span>
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-titulo text-xl font-extrabold tabular-nums">{formatPrice(price.value)}</p>
                {price.value > cheapest && <p className="text-xs text-naranja-texto">+{formatPrice(price.value - cheapest)}</p>}
              </div>
            </li>
          ))}
          {missing.map((retail) => (
            <li key={retail.id} className="flex items-center justify-between gap-3 py-3.5 text-sm">
              <Link href={`/comercios/${retail.id}`} className="font-semibold text-texto-suave hover:text-verde hover:underline">{retail.name}</Link>
              <span className="text-naranja-texto">Sin precio</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function ProductSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando el producto" className="flex animate-pulse flex-col gap-5">
      <span className="h-28 rounded-2xl bg-white/70" />
      <span className="h-96 rounded-2xl bg-white/70" />
    </div>
  );
}
