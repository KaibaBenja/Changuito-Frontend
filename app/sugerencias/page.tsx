import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { SuggestionsView } from "@/components/sugerencias/SuggestionsView";
import { PlusIcon } from "@/components/ui/Icons";
import { getAllPrices, getProducts } from "@/lib/catalogo.server";
import { getRetails } from "@/lib/comercios.server";
import { getMyReports } from "@/lib/sugerencias.server";

export const metadata: Metadata = { title: "Mis sugerencias · Changuito" };

export default function SugerenciasPage() {
  return (
    <main className="mx-auto flex w-full max-w-[860px] flex-col gap-6 px-6 pb-12 pt-8">
      <div className="appear flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-titulo text-[32px] font-extrabold leading-tight">Mis sugerencias</h1>
          <p className="max-w-xl text-texto-suave dark:text-noche-suave">Los precios que sugeriste y en qué estado está cada uno.</p>
        </div>
        {/* Una sugerencia siempre es sobre un precio publicado: se elige desde el producto */}
        <Link href="/productos"
          className="btn-pop flex h-12.5 items-center gap-2 rounded-xl bg-verde px-5.5 font-bold text-white transition-colors hover:bg-verde-oscuro">
          <PlusIcon size={18} /> Sugerir un precio
        </Link>
      </div>
      <Suspense fallback={<span aria-busy="true" aria-label="Cargando tus sugerencias" className="h-72 animate-pulse rounded-2xl bg-white/70 dark:bg-white/10" />}>
        <Suggestions />
      </Suspense>
    </main>
  );
}

async function Suggestions() {
  const [suggestions, products, prices, retails] = await Promise.all([getMyReports(), getProducts(), getAllPrices(), getRetails()]);
  return <SuggestionsView suggestions={suggestions} products={products} prices={prices} retails={retails} />;
}
