"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { useComparison } from "@/components/listas/useComparison";
import {
  addListItemAction,
  clearListItemsAction,
  deleteListItemAction,
  getListComparisonAction,
  updateListAction,
  updateListItemAction,
} from "@/app/listas/actions";
import { Changuito } from "@/components/auth/Changuito";
import { ProductPicker } from "@/components/listas/ProductPicker";
import { ArrowLeftIcon, ArrowRightIcon, BasketIcon, PencilIcon, TrashIcon, WalletIcon } from "@/components/ui/Icons";
import { Field, ModalButtons } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Modal";
import { ProductThumb } from "@/components/ui/ProductThumb";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { Toast, useToast } from "@/components/ui/Toast";
import { formatPrice, formatRelativeDate, parsePrice, plural, validatePrice } from "@/lib/format";
import type { BackendComparisonResult } from "@/lib/comparacion";
import type { Product } from "@/lib/catalogo";
import type { Category } from "@/lib/catalogo";
import type { Retail } from "@/lib/comercios";
import type { CustomCategory } from "@/lib/catalogo";
import type { ShoppingListDetail } from "@/lib/listas";

const AMOUNT_DEBOUNCE_MS = 450;

type AmountEntry = {
  itemId: string;
  /** Último valor confirmado por el servidor. Sirve para revertir si falla el siguiente guardado. */
  confirmed: number;
  latest: number;
  timer: ReturnType<typeof setTimeout> | null;
  requestId: number;
};

export function ListDetailView({
  initialList,
  initialComparison,
  listProducts,
  initialProducts,
  totalProducts,
  categories,
  retails,
  initialCustomCategories = [],
}: {
  initialList: ShoppingListDetail;
  initialComparison: BackendComparisonResult | null;
  listProducts: Product[];
  initialProducts: Product[];
  totalProducts: number;
  categories: Category[];
  retails: Retail[];
  initialCustomCategories?: CustomCategory[];
}) {
  const [list, setList] = useState(initialList);
  const [comparison, setComparison] = useState<BackendComparisonResult | null>(initialComparison);
  const [knownProducts, setKnownProducts] = useState<Product[]>(() => {
    const seen = new Set<string>();
    const merged: Product[] = [];
    for (const p of [...listProducts, ...initialProducts]) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        merged.push(p);
      }
    }
    return merged;
  });
  const [toast, showToast] = useToast();
  const [editing, setEditing] = useState<"name" | "price" | "clear" | null>(null);
  const [clearing, setClearing] = useState(false);

  // Cada refresco de comparación lleva un id: las respuestas viejas se descartan.
  const comparisonRequestId = useRef(0);
  // Cantidades pendientes: una entrada por producto, con su timer y el último valor confirmado.
  const amountEntries = useRef(new Map<string, AmountEntry>());
  const amountRequestSeq = useRef(0);

  useEffect(() => {
    const entries = amountEntries.current;
    return () => {
      for (const entry of entries.values()) {
        if (entry.timer) clearTimeout(entry.timer);
      }
      entries.clear();
      comparisonRequestId.current += 1;
    };
  }, []);

  const productById = useMemo(() => new Map(knownProducts.map((p) => [p.id, p])), [knownProducts]);
  const { best, estimate } = useComparison(comparison, retails, knownProducts);

  async function refreshComparison(hasItems: boolean) {
    const requestId = ++comparisonRequestId.current;
    if (!hasItems) {
      setComparison(null);
      return;
    }
    const res = await getListComparisonAction(list.id);
    // Si mientras tanto hubo otro refresco (o se vació la lista), esta respuesta ya no sirve.
    if (requestId !== comparisonRequestId.current) return;
    if (res.ok) setComparison(res.data ?? null);
  }

  const totalUnits = list.items.reduce((sum, item) => sum + item.amount, 0);

  function touch(changes: Partial<ShoppingListDetail>) {
    setList((prev) => {
      const next = { ...prev, ...changes, lastModifiedAt: new Date().toISOString() };
      return { ...next, itemsCount: next.items.length };
    });
  }

  function cancelPendingAmount(productId: string) {
    const entry = amountEntries.current.get(productId);
    if (entry?.timer) clearTimeout(entry.timer);
    amountEntries.current.delete(productId);
  }

  function cancelAllPendingAmounts() {
    for (const entry of amountEntries.current.values()) {
      if (entry.timer) clearTimeout(entry.timer);
    }
    amountEntries.current.clear();
  }

  async function addProduct(product: Product) {
    const productId = product.id;
    const existing = list.items.find((i) => i.productId === productId);
    // Si había un cambio de cantidad esperando, lo descartamos: la respuesta del alta manda.
    cancelPendingAmount(productId);

    const result = await addListItemAction(list.id, productId, 1);
    if (!result.ok) {
      showToast(result.error);
      return;
    }

    setKnownProducts((prev) => (prev.some((p) => p.id === product.id) ? prev : [...prev, product]));
    const saved = result.data;
    if (!saved) return;
    setList((prev) => {
      const hasItem = prev.items.some((i) => i.id === saved.id || i.productId === productId);
      const items = hasItem
        ? prev.items.map((i) => (i.id === saved.id || i.productId === productId ? saved : i))
        : [...prev.items, saved];
      return { ...prev, items, itemsCount: items.length, lastModifiedAt: new Date().toISOString() };
    });
    showToast(`${product.name} ${existing ? "+1" : "agregado a la lista"}`);
    void refreshComparison(true);
  }

  function changeAmount(productId: string, amount: number) {
    const item = list.items.find((i) => i.productId === productId);
    if (!item) return;

    // Optimista inmediato; el último valor confirmado queda en la entrada para revertir.
    setList((prev) => ({
      ...prev,
      items: prev.items.map((i) => (i.id === item.id ? { ...i, amount } : i)),
      lastModifiedAt: new Date().toISOString(),
    }));

    let entry = amountEntries.current.get(productId);
    if (!entry) {
      entry = { itemId: item.id, confirmed: item.amount, latest: amount, timer: null, requestId: 0 };
      amountEntries.current.set(productId, entry);
    } else {
      entry.latest = amount;
    }

    if (entry.timer) clearTimeout(entry.timer);
    const currentEntry = entry;

    currentEntry.timer = setTimeout(() => {
      currentEntry.timer = null;
      const requestId = ++amountRequestSeq.current;
      currentEntry.requestId = requestId;

      void updateListItemAction(list.id, currentEntry.itemId, currentEntry.latest).then((result) => {
        // Si el producto se quitó o se vació la lista, esta respuesta ya no aplica.
        if (amountEntries.current.get(productId) !== currentEntry) return;

        if (!result.ok) {
          // Si hay un cambio más nuevo esperando, no lo pisamos con este error.
          if (currentEntry.requestId !== requestId || currentEntry.timer) return;
          amountEntries.current.delete(productId);
          setList((prev) => ({
            ...prev,
            items: prev.items.map((i) =>
              i.id === currentEntry.itemId ? { ...i, amount: currentEntry.confirmed } : i),
          }));
          showToast(result.error);
          return;
        }

        const saved = result.data;
        if (!saved) return;
        currentEntry.confirmed = saved.amount;

        // Solo aplicamos la respuesta si es la última y no hay otro cambio pendiente.
        if (currentEntry.requestId !== requestId || currentEntry.timer) return;

        amountEntries.current.delete(productId);
        setList((prev) => ({
          ...prev,
          items: prev.items.map((i) => (i.id === saved.id ? saved : i)),
          lastModifiedAt: new Date().toISOString(),
        }));
        void refreshComparison(true);
      });
    }, AMOUNT_DEBOUNCE_MS);
  }

  async function removeProduct(productId: string) {
    const item = list.items.find((i) => i.productId === productId);
    if (!item) return;

    cancelPendingAmount(productId);
    const previousItems = list.items;
    touch({ items: list.items.filter((i) => i.id !== item.id) });

    const result = await deleteListItemAction(list.id, item.id);
    if (!result.ok) {
      setList((prev) => ({ ...prev, items: previousItems, itemsCount: previousItems.length }));
      showToast(result.error);
      return;
    }

    showToast(`${productById.get(productId)?.name ?? "Producto"} salió de la lista`);
    void refreshComparison(previousItems.length > 1);
  }

  async function clearList() {
    if (clearing) return;
    setClearing(true);
    cancelAllPendingAmounts();
    const result = await clearListItemsAction(list.id, list.items.map((i) => i.id));
    setClearing(false);

    if (!result.ok) {
      setEditing(null);
      showToast(result.error);
      return;
    }

    touch({ items: [] });
    void refreshComparison(false);
    setEditing(null);
    showToast("Lista vaciada");
  }

  const reference = list.referencePrice;
  const spent = estimate.cheapest?.total ?? 0;
  const over = reference > 0 && spent > reference;

  return (
    <>
      <div className="appear flex flex-col gap-3">
        <Link href="/listas" className="flex w-fit items-center gap-1.5 text-sm font-medium text-texto-suave dark:text-noche-suave hover:text-verde dark:hover:text-menta">
          <ArrowLeftIcon size={16} /> Mis listas
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate font-titulo text-[32px] font-extrabold leading-tight">{list.nameList}</h1>
              <button type="button" onClick={() => setEditing("name")} aria-label="Cambiar el nombre de la lista"
                className="grid size-11 shrink-0 place-items-center rounded-[10px] border border-borde dark:border-noche-borde bg-white dark:bg-superficie text-verde dark:text-menta hover:bg-crema dark:hover:bg-elevado">
                <PencilIcon size={18} />
              </button>
            </div>
            <p className="mt-1 text-sm text-texto-suave dark:text-noche-suave">
              Modificada <span suppressHydrationWarning>{formatRelativeDate(list.lastModifiedAt)}</span>
              {" · "}{plural(list.items.length, "producto", "productos")} · {plural(totalUnits, "artículo", "artículos")}
            </p>
          </div>
          {list.items.length > 0 ? (
            <Link href={`/listas/${list.id}/comparar`}
              className="btn-pop flex h-12.5 items-center gap-2 rounded-xl bg-verde px-5.5 font-bold text-white transition-colors hover:bg-verde-oscuro">
              Comparar precios <ArrowRightIcon size={18} />
            </Link>
          ) : (
            <span className="flex h-12.5 cursor-not-allowed items-center gap-2 rounded-xl bg-verde/50 px-5.5 font-bold text-white"
              title="Agregá productos para comparar">
              Comparar precios <ArrowRightIcon size={18} />
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          {/* Resumen */}
          <section aria-label="Resumen de la lista"
            className="appear relative overflow-hidden rounded-2xl bg-verde p-6 text-white [animation-delay:60ms]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:radial-gradient(circle_at_1px_1px,#fff_1px,transparent_0)] [background-size:18px_18px]" />
            <div className="relative flex flex-col gap-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-mostaza">Resumen del changuito</p>
                  <p className="mt-2 flex items-baseline gap-2">
                    <span className="font-titulo text-[40px] font-extrabold leading-none tabular-nums">{totalUnits}</span>
                    <span className="text-sm text-white/75">artículos en {plural(list.items.length, "producto", "productos")}</span>
                  </p>
                </div>
                <span className="grid size-11 place-items-center rounded-2xl bg-white/10 text-mostaza"><BasketIcon size={22} /></span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-white/[0.08] p-3.5">
                  <p className="text-xs uppercase tracking-wide text-white/65">Mejor total estimado</p>
                  <p className="mt-1 font-titulo text-xl font-extrabold tabular-nums">
                    {estimate.cheapest ? formatPrice(estimate.cheapest.total) : "Sin precios"}
                  </p>
                  <p className="truncate text-xs text-white/70">
                    {estimate.cheapest ? `en ${estimate.cheapest.retail.name}` : "Agregá productos para estimar"}
                  </p>
                </div>
                <div className="rounded-xl bg-white/[0.08] p-3.5">
                  <p className="text-xs uppercase tracking-wide text-white/65">Ahorro estimado</p>
                  <p className="mt-1 font-titulo text-xl font-extrabold tabular-nums text-mostaza">{formatPrice(estimate.savings)}</p>
                  <p className="text-xs text-white/70">comparando {plural(estimate.retailsCount, "comercio", "comercios")}</p>
                </div>
              </div>

              <div className="flex flex-col gap-3 rounded-xl border border-white/15 bg-white/[0.05] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 place-items-center rounded-lg bg-white/10 text-mostaza"><WalletIcon size={18} /></span>
                    <div>
                      <p className="text-xs uppercase tracking-wide text-white/65">Precio de referencia</p>
                      <p className="text-sm font-semibold tabular-nums">{formatPrice(reference)}</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => setEditing("price")}
                    className="flex h-10 items-center gap-1.5 rounded-lg border border-white/25 px-3 text-xs font-semibold text-white hover:bg-white/10">
                    <PencilIcon size={14} /> Editar
                  </button>
                </div>
                {reference > 0 && spent > 0 && (
                  <div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
                      <div className={`bar-grow h-full rounded-full ${over ? "bg-naranja" : "bg-mostaza"}`}
                        style={{ width: `${Math.min(100, (spent / reference) * 100)}%` }} />
                    </div>
                    <p className="mt-1.5 text-xs text-white/80">
                      {over ? `Te pasás ${formatPrice(spent - reference)} de tu referencia` : `Te quedan ${formatPrice(reference - spent)} de margen`}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Productos */}
          <section aria-labelledby="productos-titulo" className="appear overflow-hidden rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie [animation-delay:120ms]">
            <div className="flex items-center justify-between gap-3 border-b border-borde dark:border-noche-borde px-4 py-3.5">
              <h2 id="productos-titulo" className="flex items-center gap-2 font-titulo text-base font-extrabold">
                Productos en la lista
                <span className="rounded-full bg-crema dark:bg-elevado px-2 py-0.5 text-xs font-semibold text-texto-suave dark:text-noche-suave">{list.items.length}</span>
              </h2>
              {list.items.length > 0 && (
                <button type="button" onClick={() => setEditing("clear")}
                  className="flex h-10 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-texto-suave dark:text-noche-suave hover:text-naranja-texto dark:hover:text-naranja-claro">
                  <TrashIcon size={15} /> Vaciar lista
                </button>
              )}
            </div>

            {list.items.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                <Changuito state="idle" className="h-auto w-28" />
                <p className="font-bold">Tu changuito está vacío</p>
                <p className="text-sm text-texto-suave dark:text-noche-suave">Buscá productos en el panel y después compará precios.</p>
              </div>
            ) : (
              <ul>
                {list.items.map((item) => {
                  const product = productById.get(item.productId);
                  if (!product) return null;
                  const price = best[product.id];
                  return (
                    <li key={item.id} className="row-in group flex flex-wrap items-center gap-3 border-b border-borde/70 dark:border-noche-borde/70 px-4 py-3 last:border-0 hover:bg-crema/40 dark:hover:bg-elevado/40 sm:flex-nowrap sm:gap-4">
                      <ProductThumb product={product} />
                      <div className="min-w-0 flex-1 basis-[calc(100%-4.5rem)] sm:basis-auto">
                        <p className="truncate text-sm font-semibold">{product.name}</p>
                        <p className="truncate text-xs text-texto-suave dark:text-noche-suave">{product.brand} · {product.unitOfMeasurement}</p>
                        <p className="mt-0.5 text-xs text-verde dark:text-menta sm:hidden">{price ? `desde ${formatPrice(price)}` : "Sin precio"}</p>
                      </div>
                      <div className="hidden w-24 text-right sm:block">
                        <p className="text-sm font-medium tabular-nums">{price ? formatPrice(price) : "—"}</p>
                        <p className="text-[11px] text-texto-suave dark:text-noche-suave">mejor precio</p>
                      </div>
                      <div className="ml-15 sm:ml-0"><QuantityStepper value={item.amount} onChange={(v) => changeAmount(product.id, v)} label={`Cantidad de ${product.name}`} /></div>
                      <div className="ml-auto text-right sm:ml-0 sm:w-24">
                        <p className="text-sm font-bold tabular-nums">{price ? formatPrice(price * item.amount) : "—"}</p>
                        <p className="text-[11px] text-texto-suave dark:text-noche-suave">subtotal</p>
                      </div>
                      <button type="button" onClick={() => removeProduct(product.id)} aria-label={`Quitar ${product.name}`}
                        className="grid size-10 place-items-center rounded-[10px] text-naranja-texto dark:text-naranja-claro hover:bg-crema dark:hover:bg-elevado md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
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
            initialCustomCategories={initialCustomCategories}
            best={best}
            items={list.items}
            onAdd={addProduct}
            onToast={showToast}
          />
          <p className="rounded-2xl border border-mostaza/50 bg-mostaza/15 p-4 text-xs leading-relaxed text-texto-suave dark:text-noche-suave">
            <strong className="block text-sm text-verde dark:text-menta">Tip de Changuito</strong>
            El &quot;mejor precio&quot; es el más bajo publicado entre todos los comercios. En la comparación ves el total en cada uno.
          </p>
        </div>
      </div>

      <RenameModal open={editing === "name"} current={list.nameList} onClose={() => setEditing(null)}
        onSave={async (nameList) => {
          const result = await updateListAction(list.id, nameList, list.referencePrice);
          if (!result.ok) return result.error;
          if (!result.data) return null;
          touch({ nameList: result.data.nameList, lastModifiedAt: result.data.lastModifiedAt });
          setEditing(null);
          showToast("Nombre actualizado");
          return null;
        }} />

      <ReferencePriceModal open={editing === "price"} current={list.referencePrice} onClose={() => setEditing(null)}
        onSave={async (referencePrice) => {
          const result = await updateListAction(list.id, list.nameList, referencePrice);
          if (!result.ok) return result.error;
          if (!result.data) return null;
          touch({ referencePrice: result.data.referencePrice, lastModifiedAt: result.data.lastModifiedAt });
          setEditing(null);
          showToast("Precio de referencia actualizado");
          return null;
        }} />

      <Modal open={editing === "clear"} onClose={() => setEditing(null)} labelledBy="vaciar-titulo" role="alertdialog">
        <Changuito state="private" className="mx-auto h-auto w-24" />
        <h2 id="vaciar-titulo" className="font-titulo text-xl font-extrabold">¿Vaciar la lista?</h2>
        <p className="leading-relaxed text-texto-suave dark:text-noche-suave">Se quitan todos los productos. El nombre y el precio de referencia se mantienen.</p>
        <div className="flex flex-wrap justify-end gap-2.5">
          <button type="button" onClick={() => setEditing(null)} disabled={clearing}
            className="h-11.5 rounded-[10px] border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-4.5 text-sm font-semibold hover:bg-crema dark:hover:bg-elevado disabled:opacity-70">Cancelar</button>
          <button type="button" onClick={clearList} disabled={clearing}
            className="h-11.5 rounded-[10px] bg-naranja-texto px-4.5 text-sm font-bold text-white hover:brightness-90 disabled:opacity-70">
            {clearing ? "Vaciando…" : "Vaciar lista"}
          </button>
        </div>
      </Modal>

      <Toast message={toast} />
    </>
  );
}

function RenameModal({ open, current, onClose, onSave }: {
  open: boolean; current: string; onClose: () => void; onSave: (name: string) => Promise<string | null>;
}) {
  const ids = useId();
  const [value, setValue] = useState(current);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) { setValue(current); setError(null); setPending(false); }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (pending) return;
    const name = value.trim();
    if (!name) return setError("Ingresá un nombre.");
    if (name.length > 100) return setError("Máximo 100 caracteres.");
    setPending(true);
    const err = await onSave(name);
    setPending(false);
    if (err) setError(err);
  }

  return (
    <Modal open={open} onClose={onClose} labelledBy={`${ids}-titulo`}>
      <h2 id={`${ids}-titulo`} className="font-titulo text-[22px] font-extrabold">Nombre de la lista</h2>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field id={`${ids}-nombre`} label="Nombre" error={error}>
          <input id={`${ids}-nombre`} value={value} maxLength={100} autoFocus
            onChange={(e) => { setValue(e.target.value); setError(null); }}
            aria-invalid={!!error || undefined} aria-describedby={error ? `${ids}-nombre-error` : undefined}
            className="h-12 w-full rounded-xl border border-borde dark:border-noche-borde px-3.5 outline-verde dark:outline-menta focus:outline-2 aria-invalid:border-naranja" />
        </Field>
        <ModalButtons onCancel={onClose} submitLabel={pending ? "Guardando…" : "Guardar"} pending={pending} />
      </form>
    </Modal>
  );
}

function ReferencePriceModal({ open, current, onClose, onSave }: {
  open: boolean; current: number; onClose: () => void; onSave: (price: number) => Promise<string | null>;
}) {
  const ids = useId();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) { setValue(String(current)); setError(null); setPending(false); }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (pending) return;
    const parsed = validatePrice(value, { allowZero: true, requiredMessage: "Ingresá un precio de referencia." });
    if (parsed.error || parsed.value === null) return setError(parsed.error ?? "Ingresá un precio de referencia.");
    setPending(true);
    const err = await onSave(parsed.value);
    setPending(false);
    if (err) setError(err);
  }

  return (
    <Modal open={open} onClose={onClose} labelledBy={`${ids}-titulo`}>
      <h2 id={`${ids}-titulo`} className="font-titulo text-[22px] font-extrabold">Precio de referencia</h2>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field id={`${ids}-precio`} label="Monto en pesos" error={error} hint="Cuánto esperás gastar. Te sirve para comparar.">
          <input id={`${ids}-precio`} value={value} inputMode="decimal" autoFocus placeholder="$ 0"
            onChange={(e) => { setValue(e.target.value); setError(null); }}
            aria-invalid={!!error || undefined} aria-describedby={error ? `${ids}-precio-error` : `${ids}-precio-ayuda`}
            className="h-12 w-full rounded-xl border border-borde dark:border-noche-borde px-3.5 outline-verde dark:outline-menta focus:outline-2 aria-invalid:border-naranja" />
        </Field>
        <ModalButtons onCancel={onClose} submitLabel={pending ? "Guardando…" : "Guardar"} pending={pending} />
      </form>
    </Modal>
  );
}
