"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Changuito } from "@/components/auth/Changuito";
import { PriceMatrix } from "@/components/comparar/PriceMatrix";
import { RadiusFilterBar } from "@/components/comparar/RadiusFilterBar";
import { ReportPriceModal, type ReportTarget } from "@/components/comparar/ReportPriceModal";
import { RetailCard } from "@/components/comparar/RetailCard";
import { AlertIcon, ArrowLeftIcon, ArrowRightIcon, MapPinIcon, PlusIcon, TrendDownIcon } from "@/components/ui/Icons";
import { Toast, useToast } from "@/components/ui/Toast";
import { useGeolocation } from "@/hooks/useGeolocation";
import type { Product } from "@/lib/catalogo";
import { CORRIENTES_CENTER, type Retail } from "@/lib/comercios";
import {
  DEFAULT_RADIUS_KM,
  filterComparisonsByRadius,
  fromBackendComparison,
  type BackendComparisonResult,
} from "@/lib/comparacion";
import { formatPrice, formatRelativeDate, plural } from "@/lib/format";
import type { ShoppingListDetail } from "@/lib/listas";

type Mode = "comercio" | "producto";

export function CompareView({ list, comparison, products, retails }: {
  list: ShoppingListDetail;
  comparison: BackendComparisonResult | null;
  products: Product[];
  retails: Retail[];
}) {
  const geo = useGeolocation();
  const [mode, setMode] = useState<Mode>("comercio");
  const [radiusKm, setRadiusKm] = useState<number | null>(DEFAULT_RADIUS_KM);
  const [report, setReport] = useState<ReportTarget | null>(null);
  const [toast, showToast] = useToast();

  const origin = geo.coords ?? CORRIENTES_CENTER;
  const { comparisons: allComparisons, prices, warnings } = useMemo(
    () => fromBackendComparison(comparison, retails, products),
    [comparison, retails, products],
  );
  const { comparisons, hiddenCount } = useMemo(
    () => filterComparisonsByRadius(allComparisons, origin, radiusKm),
    [allComparisons, origin, radiusKm],
  );
  const cheapest = comparisons.find((c) => c.cheapest) ?? null;
  const mostExpensive = comparisons.filter((c) => c.comparable).reduce<typeof cheapest>((acc, c) => (!acc || c.total > acc.total ? c : acc), null);
  const savings = cheapest && mostExpensive ? mostExpensive.total - cheapest.total : 0;
  const partial = !!cheapest && cheapest.availableCount < cheapest.totalCount;
  const [expanded, setExpanded] = useState<string | null>(cheapest?.retail.id ?? null);

  const backLink = (
    <Link href={`/listas/${list.id}`} className="flex w-fit items-center gap-1.5 text-sm font-medium text-texto-suave dark:text-noche-suave hover:text-verde dark:hover:text-menta">
      <ArrowLeftIcon size={16} /> Volver a la lista
    </Link>
  );

  if (list.items.length === 0) {
    return (
      <>
        {backLink}
        <div className="appear flex flex-col items-center gap-2.5 rounded-2xl border border-dashed border-[#C9B79F] dark:border-noche-borde bg-white dark:bg-superficie px-6 py-10 text-center">
          <Changuito state="idle" className="h-auto w-32" />
          <p className="text-[17px] font-bold">Todavía no hay productos para comparar</p>
          <p className="text-sm text-texto-suave dark:text-noche-suave">Agregá productos a la lista y volvé para ver cuánto gastarías en cada comercio.</p>
          <Link href={`/listas/${list.id}`}
            className="mt-2 flex h-11 items-center gap-1.5 rounded-[10px] bg-verde px-5 text-sm font-bold text-white hover:bg-verde-oscuro">
            <PlusIcon size={16} /> Agregar productos
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="appear flex flex-col gap-3">
        {backLink}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-titulo text-[32px] font-extrabold leading-tight">Comparación de precios</h1>
              <span className="rounded-md bg-verde/10 dark:bg-menta/10 px-2 py-1 text-xs font-semibold text-verde dark:text-menta">{list.nameList}</span>
            </div>
            <p className="mt-1 text-sm text-texto-suave dark:text-noche-suave">
              {plural(list.items.length, "producto", "productos")} · {plural(retails.length, "comercio", "comercios")} · lista editada{" "}
              <span suppressHydrationWarning>{formatRelativeDate(list.lastModifiedAt)}</span>
            </p>
          </div>
          <div role="tablist" aria-label="Tipo de comparación" className="flex rounded-xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-1">
            {([["comercio", "Por comercio"], ["producto", "Producto por producto"]] as const).map(([value, label]) => (
              <button key={value} type="button" role="tab" aria-selected={mode === value} onClick={() => setMode(value)}
                className={`h-10 rounded-lg px-3.5 text-sm font-semibold transition-colors ${mode === value ? "bg-verde text-white" : "text-texto-suave dark:text-noche-suave hover:text-verde dark:hover:text-menta"}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <RadiusFilterBar
        radiusKm={radiusKm}
        onRadiusChange={setRadiusKm}
        usingUserLocation={geo.status === "granted"}
        requestingLocation={geo.status === "requesting"}
        locationMessage={geo.message}
        onRequestLocation={geo.request}
        shownCount={comparisons.length}
        hiddenCount={hiddenCount}
      />

      {cheapest ? (
        <section aria-label="Mejor opción" className="appear relative overflow-hidden rounded-2xl bg-verde p-5 text-white sm:p-6 [animation-delay:60ms]">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:radial-gradient(circle_at_1px_1px,#fff_1px,transparent_0)] [background-size:18px_18px]" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-mostaza text-verde"><TrendDownIcon size={22} /></span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-mostaza">
                  {partial ? "Mejor opción con los precios disponibles" : "Mejor opción"}
                </p>
                <p className="mt-1 font-titulo text-xl font-extrabold">{cheapest.retail.name}</p>
                <p className="mt-1 text-sm text-white/80">
                  {savings > 0
                    ? <>Ahorrás <strong className="tabular-nums text-mostaza">{formatPrice(savings)}</strong> frente a {mostExpensive?.retail.name}, el más caro.</>
                    : "Es la opción más conveniente entre los comercios comparados."}
                  {partial && ` Tiene precio para ${cheapest.availableCount} de ${cheapest.totalCount} productos.`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 sm:flex-col sm:items-end">
              <div className="sm:text-right">
                <p className="font-titulo text-[30px] font-extrabold leading-none tabular-nums">{formatPrice(cheapest.total)}</p>
                <p className="text-xs text-white/70">total estimado</p>
              </div>
              <Link href={`/comercios/${cheapest.retail.id}`}
                className="flex h-10 items-center gap-1.5 rounded-lg border border-white/30 px-3 text-xs font-semibold hover:bg-white/10">
                Ver comercio <ArrowRightIcon size={14} />
              </Link>
            </div>
          </div>
        </section>
      ) : allComparisons.length > 0 && radiusKm !== null ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-mostaza/60 bg-mostaza/15 px-4 py-3 text-sm">
          <span>
            No encontramos comercios con precios para esta lista dentro de los {radiusKm} km ({hiddenCount} afuera de este radio).
          </span>
          <button
            type="button"
            onClick={() => setRadiusKm(null)}
            className="h-9 rounded-lg bg-verde px-3.5 text-xs font-bold text-white hover:bg-verde-oscuro"
          >
            Ver toda la provincia
          </button>
        </div>
      ) : (
        <p className="rounded-2xl border border-mostaza/60 bg-mostaza/15 px-4 py-3 text-sm">
          No encontramos precios publicados para los productos de esta lista.
        </p>
      )}

      {warnings.length > 0 && (
        <ul aria-label="Avisos de la comparación" className="appear flex flex-col gap-2 rounded-2xl border border-mostaza/60 bg-mostaza/15 px-4 py-3 text-sm">
          {warnings.map((warning, i) => (
            <li key={i} className="flex items-start gap-2">
              <AlertIcon size={16} className="mt-0.5 shrink-0 text-naranja-texto dark:text-naranja-claro" />
              <span>{warning}</span>
            </li>
          ))}
        </ul>
      )}

      {mode === "comercio" ? (
        <div key="comercio" role="tabpanel" aria-label="Por comercio" className="appear flex flex-col gap-3">
          <p className="text-sm text-texto-suave dark:text-noche-suave">Ordenados de más económico a más caro según el total de tu lista. Tocá uno para ver el detalle.</p>
          {comparisons.map((c, i) => (
            <RetailCard key={c.retail.id} comparison={c} rank={i + 1} items={list.items} prices={prices} products={products}
              expanded={expanded === c.retail.id}
              onToggle={() => setExpanded(expanded === c.retail.id ? null : c.retail.id)}
              onReport={setReport} />
          ))}
        </div>
      ) : (
        <div key="producto" role="tabpanel" aria-label="Producto por producto" className="appear flex flex-col gap-4">
          <PriceMatrix items={list.items} retails={comparisons.map((c) => c.retail)} prices={prices} products={products} onReport={setReport} />
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-4 py-3">
            <p className="text-sm text-texto-suave dark:text-noche-suave">El total de cada comercio suma solo los productos que tienen precio.</p>
            <Link href="/mapa" className="flex h-10 items-center gap-1.5 text-sm font-semibold text-verde dark:text-menta hover:underline">
              <MapPinIcon size={16} /> Ver comercios en el mapa
            </Link>
          </div>
        </div>
      )}

      <p className="text-xs text-texto-suave dark:text-noche-suave">Fuentes: SEPA, API y carga manual. Los productos discontinuados se excluyen automáticamente.</p>

      <ReportPriceModal target={report} onClose={() => setReport(null)}
        onSent={() => { setReport(null); showToast("¡Gracias! Tu reporte quedó pendiente de revisión"); }} />
      <Toast message={toast} />
    </>
  );
}
