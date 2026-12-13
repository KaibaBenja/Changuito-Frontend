import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RetailHeader } from "@/components/comercios/RetailHeader";
import { ReviewsSection } from "@/components/comercios/ReviewsSection";
import { ArrowLeftIcon, ClockIcon, GlobeIcon, MapPinIcon } from "@/components/ui/Icons";
import { retailAddress, scheduleRows } from "@/lib/comercios";
import { getRetailById, getReviews } from "@/lib/comercios.server";

export const metadata: Metadata = { title: "Comercio · Changuito" };

export default function ComercioPage({ params }: PageProps<"/comercios/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-[1160px] flex-col gap-5 px-6 pb-12 pt-8">
      <Link href="/mapa" className="flex w-fit items-center gap-1.5 text-sm font-medium text-texto-suave dark:text-noche-suave hover:text-verde dark:hover:text-menta">
        <ArrowLeftIcon size={16} /> Volver al mapa
      </Link>
      <Suspense fallback={<RetailSkeleton />}>
        <Retail params={params} />
      </Suspense>
    </main>
  );
}

async function Retail({ params }: { params: PageProps<"/comercios/[id]">["params"] }) {
  const { id } = await params;
  const [retail, reviews] = await Promise.all([getRetailById(id), getReviews(id)]);
  if (!retail) notFound();

  return (
    <>
      <RetailHeader retail={retail} />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <ReviewsSection retail={retail} initialReviews={reviews} />

        <aside className="flex flex-col gap-4">
          <section aria-labelledby="info-titulo" className="appear rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-5 [animation-delay:120ms]">
            <h2 id="info-titulo" className="font-titulo text-base font-extrabold">Información del comercio</h2>
            <div className="mt-3 flex flex-col gap-2.5 text-sm">
              <p className="flex items-start gap-2 text-texto-suave dark:text-noche-suave">
                <MapPinIcon size={16} className="mt-0.5 shrink-0 text-verde dark:text-menta" /> {retailAddress(retail)}, {retail.zone}, Corrientes
              </p>
              {retail.url && (
                <a href={retail.url} target="_blank" rel="noreferrer" className="flex items-start gap-2 font-medium text-verde dark:text-menta hover:underline">
                  <GlobeIcon size={16} className="mt-0.5 shrink-0" /> {retail.url.replace(/^https?:\/\//, "")}
                </a>
              )}
              {retail.dataSource && (
                <div className="rounded-xl bg-crema/60 dark:bg-elevado/60 px-3 py-2.5">
                  <p className="text-[11px] uppercase tracking-wide text-texto-suave dark:text-noche-suave">Fuente de precios</p>
                  <p className="mt-0.5 font-semibold">{retail.dataSource}</p>
                </div>
              )}
            </div>
          </section>

          <section aria-labelledby="horarios-titulo" className="appear rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-5 [animation-delay:180ms]">
            <h2 id="horarios-titulo" className="flex items-center gap-2 font-titulo text-base font-extrabold">
              <ClockIcon size={17} className="text-verde dark:text-menta" /> Horarios de atención
            </h2>
            <dl className="mt-3 flex flex-col gap-2 text-sm">
              {scheduleRows(retail).map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-3 border-b border-dashed border-borde dark:border-noche-borde pb-2 last:border-0 last:pb-0">
                  <dt className="text-texto-suave dark:text-noche-suave">{row.label}</dt>
                  <dd className="font-semibold tabular-nums">{row.hours}</dd>
                </div>
              ))}
            </dl>
          </section>

          <div className="appear rounded-2xl border border-verde/20 dark:border-menta/20 bg-verde/5 dark:bg-menta/5 p-5 [animation-delay:240ms]">
            <p className="text-sm font-bold text-verde dark:text-menta">¿Comprás seguido acá?</p>
            <p className="mt-1 text-xs leading-relaxed text-texto-suave dark:text-noche-suave">Armá tu lista y compará el total de este comercio con el resto antes de salir.</p>
            <Link href="/listas" className="mt-3 flex h-10 w-fit items-center rounded-lg bg-verde px-3.5 text-[13px] font-semibold text-white hover:bg-verde-oscuro">
              Ir a mis listas
            </Link>
          </div>
        </aside>
      </div>
    </>
  );
}

function RetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando el comercio" className="flex animate-pulse flex-col gap-5">
      <span className="h-52 rounded-2xl bg-white/70 dark:bg-superficie/70" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <span className="h-96 rounded-2xl bg-white/70 dark:bg-superficie/70" />
        <span className="h-72 rounded-2xl bg-white/70 dark:bg-superficie/70" />
      </div>
    </div>
  );
}
