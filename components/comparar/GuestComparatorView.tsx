"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { compareAdHocAction, saveDraftAsListAction } from "@/app/comparar/actions";
import { Changuito } from "@/components/auth/Changuito";
import { PriceMatrix } from "@/components/comparar/PriceMatrix";
import { RadiusFilterBar } from "@/components/comparar/RadiusFilterBar";
import { ReportPriceModal, type ReportTarget } from "@/components/comparar/ReportPriceModal";
import { RetailCard } from "@/components/comparar/RetailCard";
import { ProductPicker } from "@/components/listas/ProductPicker";
import { useUser } from "@/components/providers/UserProvider";
import { Field, ModalButtons } from "@/components/ui/Form";
import {
  AlertIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  BasketIcon,
  MapPinIcon,
  PlusIcon,
  TrashIcon,
  TrendDownIcon,
} from "@/components/ui/Icons";
import { Modal } from "@/components/ui/Modal";
import { ProductThumb } from "@/components/ui/ProductThumb";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { Toast, useToast } from "@/components/ui/Toast";
import { useGeolocation } from "@/hooks/useGeolocation";
import { bestPrices, type Category, type Product } from "@/lib/catalogo";
import { CORRIENTES_CENTER, type Retail } from "@/lib/comercios";
import {
  DEFAULT_RADIUS_KM,
  filterComparisonsByRadius,
  fromBackendComparison,
  type BackendComparisonResult,
} from "@/lib/comparacion";
import { formatPrice, parsePrice, plural } from "@/lib/format";
import type { ShoppingListItem } from "@/lib/listas";

const STORAGE_KEY = "changuito_lista_rapida_v1";

type DraftEntry = {
  product: Product;
  amount: number;
};

const EMPTY_DRAFT: DraftEntry[] = [];
const draftListeners = new Set<() => void>();
let cachedDraftRaw: string | null | undefined = undefined;
let cachedDraftSnapshot: DraftEntry[] = EMPTY_DRAFT;

function subscribeDraft(listener: () => void) {
  draftListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    draftListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getDraftSnapshot(): DraftEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedDraftRaw) return cachedDraftSnapshot;
    cachedDraftRaw = raw;
    if (!raw) {
      cachedDraftSnapshot = EMPTY_DRAFT;
      return cachedDraftSnapshot;
    }
    const parsed = JSON.parse(raw) as DraftEntry[];
    cachedDraftSnapshot = Array.isArray(parsed)
      ? parsed.filter((e) => e && e.product && typeof e.product.id === "string" && typeof e.amount === "number" && e.amount > 0)
      : EMPTY_DRAFT;
    return cachedDraftSnapshot;
  } catch {
    return EMPTY_DRAFT;
  }
}

function getServerDraftSnapshot(): DraftEntry[] {
  return EMPTY_DRAFT;
}

function writeDraft(updater: (prev: DraftEntry[]) => DraftEntry[]) {
  const next = updater(getDraftSnapshot());
  try {
    const serialized = next.length > 0 ? JSON.stringify(next) : "";
    if (serialized) window.localStorage.setItem(STORAGE_KEY, serialized);
    else window.localStorage.removeItem(STORAGE_KEY);
    cachedDraftRaw = serialized || null;
    cachedDraftSnapshot = next;
  } catch {
    cachedDraftSnapshot = next;
  }
  draftListeners.forEach((listener) => listener());
}

type Step = "lista" | "comparar";
type CompareMode = "comercio" | "producto";

export function GuestComparatorView({
  initialProducts,
  totalProducts,
  categories,
  retails,
}: {
  initialProducts: Product[];
  totalProducts: number;
  categories: Category[];
  retails: Retail[];
}) {
  const geo = useGeolocation();
  const entries = useSyncExternalStore(subscribeDraft, getDraftSnapshot, getServerDraftSnapshot);
  const [step, setStep] = useState<Step>("lista");
  const [mode, setMode] = useState<CompareMode>("comercio");
  const [radiusKm, setRadiusKm] = useState<number | null>(DEFAULT_RADIUS_KM);
  const [comparison, setComparison] = useState<BackendComparisonResult | null>(null);
  const [comparing, setComparing] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [report, setReport] = useState<ReportTarget | null>(null);
  const [authPrompt, setAuthPrompt] = useState<string | null>(null);
  const [toast, showToast] = useToast();
  const reqIdRef = useRef(0);

  // Recalcular comparación en el backend (POST /api/comparisons, público) cuando cambian los ítems
  useEffect(() => {
    if (entries.length === 0) return;

    const reqId = ++reqIdRef.current;
    const payload = entries.map((e) => ({ productId: e.product.id, amount: e.amount }));
    const timer = setTimeout(async () => {
      setComparing(true);
      const res = await compareAdHocAction(payload);
      if (reqId !== reqIdRef.current) return;
      setComparing(false);
      if (res.ok) {
        setComparison(res.data);
      } else {
        showToast(res.error);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [entries, showToast]);

  const activeComparison = entries.length === 0 ? null : comparison;
  const activeComparing = entries.length > 0 && comparing;

  const origin = geo.coords ?? CORRIENTES_CENTER;
  const items: ShoppingListItem[] = useMemo(
    () => entries.map((e) => ({ id: e.product.id, productId: e.product.id, amount: e.amount })),
    [entries],
  );
  const products = useMemo(() => entries.map((e) => e.product), [entries]);
  const derived = useMemo(
    () => fromBackendComparison(activeComparison, retails, products),
    [activeComparison, retails, products],
  );
  const { comparisons: nearbyComparisons, hiddenCount } = useMemo(
    () => filterComparisonsByRadius(derived.comparisons, origin, radiusKm),
    [derived.comparisons, origin, radiusKm],
  );
  const nearbyRetailIds = useMemo(() => new Set(nearbyComparisons.map((c) => c.retail.id)), [nearbyComparisons]);
  const nearbyPrices = useMemo(
    () => derived.prices.filter((p) => nearbyRetailIds.has(p.retailId)),
    [derived.prices, nearbyRetailIds],
  );
  const best = useMemo(() => bestPrices(nearbyPrices), [nearbyPrices]);

  const cheapest = nearbyComparisons.find((c) => c.cheapest) ?? null;
  const mostExpensive = nearbyComparisons
    .filter((c) => c.comparable)
    .reduce<typeof cheapest>((acc, c) => (!acc || c.total > acc.total ? c : acc), null);
  const savings = cheapest && mostExpensive ? Math.max(0, mostExpensive.total - cheapest.total) : 0;
  const comparableCount = nearbyComparisons.filter((c) => c.comparable).length;
  const partial = !!cheapest && cheapest.availableCount < cheapest.totalCount;
  const totalUnits = entries.reduce((sum, e) => sum + e.amount, 0);

  function addProduct(product: Product) {
    const exists = entries.some((e) => e.product.id === product.id);
    writeDraft((prev) =>
      exists
        ? prev.map((e) => (e.product.id === product.id ? { ...e, amount: e.amount + 1 } : e))
        : [...prev, { product, amount: 1 }],
    );
    showToast(`${product.name} ${exists ? "+1" : "agregado a la lista"}`);
  }

  function changeAmount(productId: string, amount: number) {
    writeDraft((prev) => prev.map((e) => (e.product.id === productId ? { ...e, amount } : e)));
  }

  function removeProduct(productId: string) {
    const found = entries.find((e) => e.product.id === productId);
    writeDraft((prev) => prev.filter((e) => e.product.id !== productId));
    if (found) showToast(`${found.product.name} salió de la lista`);
  }

  function openCompare() {
    if (entries.length === 0) return;
    setExpanded(cheapest?.retail.id ?? nearbyComparisons[0]?.retail.id ?? null);
    setStep("comparar");
  }

  return (
    <>
      <div className="appear flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-naranja-texto dark:text-naranja-claro">Sin necesidad de iniciar sesión</p>
            <h1 className="font-titulo text-[32px] font-extrabold leading-tight">
              {step === "lista" ? "Armá tu lista y compará" : "Comparación de precios"}
            </h1>
            <p className="mt-1 text-sm text-texto-suave dark:text-noche-suave">
              {entries.length === 0
                ? "Elegí productos del catálogo real de Corrientes para ver en qué supermercado te conviene comprar."
                : `${plural(entries.length, "producto", "productos")} · ${plural(totalUnits, "artículo", "artículos")} · ${plural(retails.length, "comercio", "comercios")}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {entries.length > 0 && (
              <button
                type="button"
                onClick={() => setSaveOpen(true)}
                className="flex h-12 items-center gap-2 rounded-xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-4 text-sm font-semibold text-verde dark:text-menta hover:bg-crema dark:hover:bg-elevado"
              >
                Guardar lista
              </button>
            )}

            {step === "lista" ? (
              entries.length > 0 ? (
                <button
                  type="button"
                  onClick={openCompare}
                  className="btn-pop flex h-12 items-center gap-2 rounded-xl bg-verde px-5.5 font-bold text-white transition-colors hover:bg-verde-oscuro"
                >
                  Comparar precios <ArrowRightIcon size={18} />
                </button>
              ) : (
                <span
                  className="flex h-12 cursor-not-allowed items-center gap-2 rounded-xl bg-verde/50 px-5.5 font-bold text-white"
                  title="Agregá productos para comparar"
                >
                  Comparar precios <ArrowRightIcon size={18} />
                </span>
              )
            ) : (
              <button
                type="button"
                onClick={() => setStep("lista")}
                className="flex h-12 items-center gap-2 rounded-xl bg-verde px-5 font-bold text-white transition-colors hover:bg-verde-oscuro"
              >
                <ArrowLeftIcon size={17} /> Editar lista
              </button>
            )}
          </div>
        </div>
      </div>

      {step === "lista" ? (
        <div className="grid items-start gap-5 lg:grid-cols-[1.65fr_1fr]">
          <div className="flex min-w-0 flex-col gap-5">
            {/* Resumen */}
            <section
              aria-label="Resumen de tu changuito"
              className="appear relative overflow-hidden rounded-2xl bg-verde p-6 text-white [animation-delay:60ms]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:radial-gradient(circle_at_1px_1px,#fff_1px,transparent_0)] [background-size:18px_18px]"
              />
              <div className="relative flex flex-col gap-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-mostaza">Lista rápida</p>
                    <p className="mt-2 flex items-baseline gap-2">
                      <span className="font-titulo text-[40px] font-extrabold leading-none tabular-nums">{totalUnits}</span>
                      <span className="text-sm text-white/75">
                        artículos en {plural(entries.length, "producto", "productos")}
                      </span>
                    </p>
                  </div>
                  <span className="grid size-11 place-items-center rounded-2xl bg-white/10 text-mostaza">
                    <BasketIcon size={22} />
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-white/[0.08] p-3.5">
                    <p className="text-xs uppercase tracking-wide text-white/65">Mejor total estimado</p>
                    <p className="mt-1 font-titulo text-xl font-extrabold tabular-nums">
                      {activeComparing ? "Calculando…" : cheapest ? formatPrice(cheapest.total) : "Sin precios"}
                    </p>
                    <p className="truncate text-xs text-white/70">
                      {cheapest
                        ? `en ${cheapest.retail.name}`
                        : entries.length === 0
                          ? "Agregá productos para estimar"
                          : "No encontramos precios para estos productos"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/[0.08] p-3.5">
                    <p className="text-xs uppercase tracking-wide text-white/65">Ahorro estimado</p>
                    <p className="mt-1 font-titulo text-xl font-extrabold tabular-nums text-mostaza">
                      {formatPrice(savings)}
                    </p>
                    <p className="text-xs text-white/70">
                      comparando {plural(comparableCount, "comercio", "comercios")}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Productos en la lista */}
            <section
              aria-labelledby="productos-lista-rapida"
              className="appear overflow-hidden rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie [animation-delay:120ms]"
            >
              <div className="flex items-center justify-between gap-3 border-b border-borde dark:border-noche-borde px-4 py-3.5">
                <h2 id="productos-lista-rapida" className="flex items-center gap-2 font-titulo text-base font-extrabold">
                  Productos en tu lista
                  <span className="rounded-full bg-crema dark:bg-elevado px-2 py-0.5 text-xs font-semibold text-texto-suave dark:text-noche-suave">
                    {entries.length}
                  </span>
                </h2>
                {entries.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setClearOpen(true)}
                    className="flex h-10 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-texto-suave dark:text-noche-suave hover:text-naranja-texto dark:hover:text-naranja-claro"
                  >
                    <TrashIcon size={15} /> Vaciar lista
                  </button>
                )}
              </div>

              {entries.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                  <Changuito state="idle" className="h-auto w-28" />
                  <p className="font-bold">Tu changuito está vacío</p>
                  <p className="text-sm text-texto-suave dark:text-noche-suave">
                    Buscá productos en el panel de la derecha para armar tu lista y comparar precios al instante.
                  </p>
                </div>
              ) : (
                <ul>
                  {entries.map(({ product, amount }) => {
                    const price = best[product.id];
                    return (
                      <li
                        key={product.id}
                        className="row-in group flex flex-wrap items-center gap-3 border-b border-borde/70 dark:border-noche-borde/70 px-4 py-3 last:border-0 hover:bg-crema/40 dark:hover:bg-elevado/40 sm:flex-nowrap sm:gap-4"
                      >
                        <ProductThumb product={product} />
                        <div className="min-w-0 flex-1 basis-[calc(100%-4.5rem)] sm:basis-auto">
                          <p className="truncate text-sm font-semibold">{product.name}</p>
                          <p className="truncate text-xs text-texto-suave dark:text-noche-suave">
                            {product.brand} · {product.unitOfMeasurement}
                          </p>
                          <p className="mt-0.5 text-xs text-verde dark:text-menta sm:hidden">
                            {price ? `desde ${formatPrice(price)}` : "Sin precio"}
                          </p>
                        </div>
                        <div className="hidden w-24 text-right sm:block">
                          <p className="text-sm font-medium tabular-nums">{price ? formatPrice(price) : "—"}</p>
                          <p className="text-[11px] text-texto-suave dark:text-noche-suave">mejor precio</p>
                        </div>
                        <div className="ml-15 sm:ml-0">
                          <QuantityStepper
                            value={amount}
                            onChange={(v) => changeAmount(product.id, v)}
                            label={`Cantidad de ${product.name}`}
                          />
                        </div>
                        <div className="ml-auto text-right sm:ml-0 sm:w-24">
                          <p className="text-sm font-bold tabular-nums">
                            {price ? formatPrice(price * amount) : "—"}
                          </p>
                          <p className="text-[11px] text-texto-suave dark:text-noche-suave">subtotal</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeProduct(product.id)}
                          aria-label={`Quitar ${product.name}`}
                          className="grid size-10 place-items-center rounded-[10px] text-naranja-texto dark:text-naranja-claro hover:bg-crema dark:hover:bg-elevado md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100"
                        >
                          <TrashIcon size={17} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          <div className="flex flex-col gap-4 lg:sticky lg:top-6">
            <ProductPicker
              initialProducts={initialProducts}
              totalProducts={totalProducts}
              categories={categories}
              allowCustomCategories={false}
              best={best}
              items={items}
              onAdd={addProduct}
              onToast={showToast}
            />
            <p className="rounded-2xl border border-mostaza/50 bg-mostaza/15 p-4 text-xs leading-relaxed text-texto-suave dark:text-noche-suave">
              <strong className="block text-sm text-verde dark:text-menta">¿Querés guardar esta lista?</strong>
              Podés armar y comparar sin cuenta. Solo necesitás registrarte para guardar listas, crear categorías personales, dejar reseñas o reportar precios.
            </p>
          </div>
        </div>
      ) : entries.length === 0 ? (
        <div className="appear flex flex-col items-center gap-2.5 rounded-2xl border border-dashed border-[#C9B79F] dark:border-noche-borde bg-white dark:bg-superficie px-6 py-10 text-center">
          <Changuito state="idle" className="h-auto w-32" />
          <p className="text-[17px] font-bold">Todavía no hay productos para comparar</p>
          <button
            type="button"
            onClick={() => setStep("lista")}
            className="mt-2 flex h-11 items-center gap-1.5 rounded-[10px] bg-verde px-5 text-sm font-bold text-white hover:bg-verde-oscuro"
          >
            <PlusIcon size={16} /> Agregar productos
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-texto-suave dark:text-noche-suave">
              {activeComparing ? "Actualizando precios…" : "Ordenados por cobertura y total más económico."}
            </p>
            <div role="tablist" aria-label="Tipo de comparación" className="flex rounded-xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-1">
              {([["comercio", "Por comercio"], ["producto", "Producto por producto"]] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={mode === value}
                  onClick={() => setMode(value)}
                  className={`h-10 rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                    mode === value ? "bg-verde text-white" : "text-texto-suave dark:text-noche-suave hover:text-verde dark:hover:text-menta"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <RadiusFilterBar
            radiusKm={radiusKm}
            onRadiusChange={setRadiusKm}
            usingUserLocation={geo.status === "granted"}
            requestingLocation={geo.status === "requesting"}
            locationMessage={geo.message}
            onRequestLocation={geo.request}
            shownCount={nearbyComparisons.length}
            hiddenCount={hiddenCount}
          />

          {cheapest ? (
            <section
              aria-label="Mejor opción"
              className="appear relative overflow-hidden rounded-2xl bg-verde p-5 text-white sm:p-6 [animation-delay:60ms]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:radial-gradient(circle_at_1px_1px,#fff_1px,transparent_0)] [background-size:18px_18px]"
              />
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-mostaza text-verde">
                    <TrendDownIcon size={22} />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-mostaza">
                      {partial ? "Mejor opción con los precios disponibles" : "Mejor opción"}
                    </p>
                    <p className="mt-1 font-titulo text-xl font-extrabold">{cheapest.retail.name}</p>
                    <p className="mt-1 text-sm text-white/80">
                      {savings > 0 ? (
                        <>
                          Ahorrás <strong className="tabular-nums text-mostaza">{formatPrice(savings)}</strong> frente a{" "}
                          {mostExpensive?.retail.name}, el más caro.
                        </>
                      ) : (
                        "Es la opción más conveniente entre los comercios comparados."
                      )}
                      {partial && ` Tiene precio para ${cheapest.availableCount} de ${cheapest.totalCount} productos.`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                  <div className="sm:text-right">
                    <p className="font-titulo text-[30px] font-extrabold leading-none tabular-nums">
                      {formatPrice(cheapest.total)}
                    </p>
                    <p className="text-xs text-white/70">total estimado</p>
                  </div>
                  <Link
                    href={`/comercios/${cheapest.retail.id}`}
                    className="flex h-10 items-center gap-1.5 rounded-lg border border-white/30 px-3 text-xs font-semibold hover:bg-white/10"
                  >
                    Ver comercio <ArrowRightIcon size={14} />
                  </Link>
                </div>
              </div>
            </section>
          ) : derived.comparisons.length > 0 && radiusKm !== null ? (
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

          {derived.warnings.length > 0 && (
            <ul
              aria-label="Avisos de la comparación"
              className="appear flex flex-col gap-2 rounded-2xl border border-mostaza/60 bg-mostaza/15 px-4 py-3 text-sm"
            >
              {derived.warnings.map((warning, i) => (
                <li key={i} className="flex items-start gap-2">
                  <AlertIcon size={16} className="mt-0.5 shrink-0 text-naranja-texto dark:text-naranja-claro" />
                  <span>{warning}</span>
                </li>
              ))}
            </ul>
          )}

          <Suspense fallback={null}>
            <ComparisonResults
              mode={mode}
              comparisons={nearbyComparisons}
              items={items}
              prices={nearbyPrices}
              products={products}
              expanded={expanded}
              onToggle={(id) => setExpanded(expanded === id ? null : id)}
              onRequestReport={(target, isLoggedIn) => {
                if (!isLoggedIn) {
                  setAuthPrompt("Iniciá sesión para reportar un precio incorrecto.");
                } else {
                  setReport(target);
                }
              }}
            />
          </Suspense>

          <p className="text-xs text-texto-suave dark:text-noche-suave">
            Fuentes: SEPA, API y carga manual. Los productos discontinuados se excluyen automáticamente.
          </p>
        </div>
      )}

      <Suspense fallback={null}>
        <SaveDraftModal
          open={saveOpen}
          defaultPrice={cheapest?.total ?? 0}
          items={items}
          onClose={() => setSaveOpen(false)}
          onSaved={() => {
            writeDraft(() => []);
          }}
        />
      </Suspense>

      <Modal open={clearOpen} onClose={() => setClearOpen(false)} labelledBy="vaciar-rapida-titulo" role="alertdialog">
        <Changuito state="private" className="mx-auto h-auto w-24" />
        <h2 id="vaciar-rapida-titulo" className="font-titulo text-xl font-extrabold">¿Vaciar tu lista?</h2>
        <p className="leading-relaxed text-texto-suave dark:text-noche-suave">Se quitan todos los productos seleccionados.</p>
        <div className="flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setClearOpen(false)}
            className="h-11.5 rounded-[10px] border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-4.5 text-sm font-semibold hover:bg-crema dark:hover:bg-elevado"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              writeDraft(() => []);
              setComparison(null);
              setClearOpen(false);
              setStep("lista");
              showToast("Lista vaciada");
            }}
            className="h-11.5 rounded-[10px] bg-naranja-texto px-4.5 text-sm font-bold text-white hover:brightness-90"
          >
            Vaciar lista
          </button>
        </div>
      </Modal>

      <Modal open={authPrompt !== null} onClose={() => setAuthPrompt(null)} labelledBy="requiere-cuenta-titulo">
        <Changuito state="idle" className="mx-auto h-auto w-24" />
        <h2 id="requiere-cuenta-titulo" className="font-titulo text-xl font-extrabold">Necesitás iniciar sesión</h2>
        <p className="leading-relaxed text-texto-suave dark:text-noche-suave">{authPrompt}</p>
        <div className="flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setAuthPrompt(null)}
            className="h-11 rounded-[10px] border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-4 text-sm font-semibold hover:bg-crema dark:hover:bg-elevado"
          >
            Ahora no
          </button>
          <Link
            href="/login"
            className="flex h-11 items-center rounded-[10px] bg-verde px-4.5 text-sm font-bold text-white hover:bg-verde-oscuro"
          >
            Iniciar sesión
          </Link>
        </div>
      </Modal>

      <ReportPriceModal
        target={report}
        onClose={() => setReport(null)}
        onSent={() => {
          setReport(null);
          showToast("¡Gracias! Tu reporte quedó pendiente de revisión");
        }}
      />
      <Toast message={toast} />
    </>
  );
}

function ComparisonResults({
  mode,
  comparisons,
  items,
  prices,
  products,
  expanded,
  onToggle,
  onRequestReport,
}: {
  mode: CompareMode;
  comparisons: ReturnType<typeof fromBackendComparison>["comparisons"];
  items: ShoppingListItem[];
  prices: ReturnType<typeof fromBackendComparison>["prices"];
  products: Product[];
  expanded: string | null;
  onToggle: (retailId: string) => void;
  onRequestReport: (target: ReportTarget, isLoggedIn: boolean) => void;
}) {
  const user = useUser();
  const handleReport = (target: ReportTarget) => onRequestReport(target, Boolean(user));

  if (mode === "comercio") {
    return (
      <div key="comercio" role="tabpanel" aria-label="Por comercio" className="appear flex flex-col gap-3">
        {comparisons.map((c, i) => (
          <RetailCard
            key={c.retail.id}
            comparison={c}
            rank={i + 1}
            items={items}
            prices={prices}
            products={products}
            expanded={expanded === c.retail.id}
            onToggle={() => onToggle(c.retail.id)}
            onReport={handleReport}
          />
        ))}
      </div>
    );
  }

  return (
    <div key="producto" role="tabpanel" aria-label="Producto por producto" className="appear flex flex-col gap-4">
      <PriceMatrix
        items={items}
        retails={comparisons.map((c) => c.retail)}
        prices={prices}
        products={products}
        onReport={handleReport}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-4 py-3">
        <p className="text-sm text-texto-suave dark:text-noche-suave">El total de cada comercio suma solo los productos que tienen precio.</p>
        <Link href="/mapa" className="flex h-10 items-center gap-1.5 text-sm font-semibold text-verde dark:text-menta hover:underline">
          <MapPinIcon size={16} /> Ver comercios en el mapa
        </Link>
      </div>
    </div>
  );
}

function SaveDraftModal({
  open,
  defaultPrice,
  items,
  onClose,
  onSaved,
}: {
  open: boolean;
  defaultPrice: number;
  items: ShoppingListItem[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const user = useUser();
  const router = useRouter();
  const ids = useId();
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setName("");
      setPrice(defaultPrice > 0 ? String(Math.round(defaultPrice)) : "0");
      setError(null);
      setPending(false);
    }
  }

  if (!user) {
    return (
      <Modal open={open} onClose={onClose} labelledBy={`${ids}-guest-titulo`}>
        <Changuito state="idle" className="mx-auto h-auto w-24" />
        <h2 id={`${ids}-guest-titulo`} className="font-titulo text-[22px] font-extrabold">
          Guardá tu lista en Changuito
        </h2>
        <p className="text-sm leading-relaxed text-texto-suave dark:text-noche-suave">
          Creá una cuenta gratis o iniciá sesión para guardar tus listas, armar categorías personalizadas, publicar reseñas y reportar precios.
          Tu lista actual queda guardada en este navegador para que no la pierdas.
        </p>
        <div className="flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-[10px] border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-4 text-sm font-semibold hover:bg-crema dark:hover:bg-elevado"
          >
            Seguir sin cuenta
          </button>
          <Link
            href="/login"
            className="flex h-11 items-center rounded-[10px] border border-verde/30 dark:border-menta/30 bg-white dark:bg-superficie px-4 text-sm font-semibold text-verde dark:text-menta hover:bg-crema dark:hover:bg-elevado"
          >
            Iniciar sesión
          </Link>
          <Link
            href="/register"
            className="flex h-11 items-center rounded-[10px] bg-verde px-4.5 text-sm font-bold text-white hover:bg-verde-oscuro"
          >
            Crear cuenta gratis
          </Link>
        </div>
      </Modal>
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (pending) return;

    const nameList = name.trim();
    const referencePrice = parsePrice(price);
    if (!nameList) return setError("Ingresá un nombre para tu lista.");
    if (nameList.length > 100) return setError("Máximo 100 caracteres.");
    if (Number.isNaN(referencePrice) || referencePrice < 0) return setError("Ingresá un precio de referencia válido.");

    setPending(true);
    const result = await saveDraftAsListAction(
      nameList,
      referencePrice,
      items.map((i) => ({ productId: i.productId, amount: i.amount })),
    );
    setPending(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    onSaved();
    onClose();
    router.push(`/listas/${result.data.id}`);
  }

  return (
    <Modal open={open} onClose={onClose} labelledBy={`${ids}-save-titulo`}>
      <Changuito state="happy" className="mx-auto h-auto w-24" />
      <h2 id={`${ids}-save-titulo`} className="font-titulo text-[22px] font-extrabold">
        Guardar en Mis listas
      </h2>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field id={`${ids}-nombre`} label="Nombre de la lista" error={error}>
          <input
            id={`${ids}-nombre`}
            value={name}
            maxLength={100}
            autoFocus
            placeholder="Ej.: Compras de la semana"
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            className="h-12 w-full rounded-xl border border-borde dark:border-noche-borde px-3.5 outline-verde dark:outline-menta focus:outline-2"
          />
        </Field>
        <Field id={`${ids}-precio`} label="Precio de referencia" hint="Cuánto esperás gastar. Te sirve para comparar.">
          <input
            id={`${ids}-precio`}
            value={price}
            inputMode="decimal"
            placeholder="$ 0"
            onChange={(e) => {
              setPrice(e.target.value);
              setError(null);
            }}
            className="h-12 w-full rounded-xl border border-borde dark:border-noche-borde px-3.5 outline-verde dark:outline-menta focus:outline-2"
          />
        </Field>
        <ModalButtons onCancel={onClose} submitLabel={pending ? "Guardando…" : "Guardar lista"} pending={pending} />
      </form>
    </Modal>
  );
}
