"use client";

import Link from "next/link";
import { useEffect, useId, useState, type FormEvent } from "react";
import {
  addProductToCustomCategoryAction,
  createCustomCategoryAction,
  deleteCustomCategoryAction,
  removeProductFromCustomCategoryAction,
} from "@/app/listas/actions";
import { Field, ModalButtons } from "@/components/ui/Form";
import { CheckIcon, CloseIcon, PlusIcon, SearchIcon, SparklesIcon, StarIcon, TrashIcon } from "@/components/ui/Icons";
import { Modal } from "@/components/ui/Modal";
import { ProductThumb } from "@/components/ui/ProductThumb";
import { categoryIcon, type Category, type CustomCategory, type Product } from "@/lib/catalogo";
import { formatPrice } from "@/lib/format";
import type { ShoppingListItem } from "@/lib/listas";

const PAGE_SIZE = 40;

export function ProductPicker({
  initialProducts,
  totalProducts,
  categories,
  initialCustomCategories = [],
  allowCustomCategories = true,
  best,
  items,
  onAdd,
  onToast,
}: {
  initialProducts: Product[];
  totalProducts: number;
  categories: Category[];
  initialCustomCategories?: CustomCategory[];
  allowCustomCategories?: boolean;
  best: Record<string, number>;
  items: ShoppingListItem[];
  onAdd: (product: Product) => void;
  onToast: (message: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [unfilteredProducts, setUnfilteredProducts] = useState<Product[]>(initialProducts);
  const [remoteProducts, setRemoteProducts] = useState<Product[]>([]);
  const [remoteTotal, setRemoteTotal] = useState<number>(totalProducts);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [custom, setCustom] = useState<CustomCategory[]>(initialCustomCategories);
  const [customId, setCustomId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const isFiltered = search.trim() !== "" || categoryId !== null;
  const activeCustom = allowCustomCategories ? (custom.find((c) => c.id === customId) ?? null) : null;
  const amounts = new Map(items.map((i) => [i.productId, i.amount]));

  // Búsqueda paginada en servidor para soportar decenas de miles de productos (SEPA) sin tildar el navegador
  useEffect(() => {
    const trimmed = search.trim();
    if (!trimmed && !categoryId) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: "0" });
        if (trimmed) params.set("q", trimmed);
        if (categoryId) params.set("categoryId", categoryId);
        const res = await fetch(`/api/catalogo/productos?${params.toString()}`, { signal: controller.signal });
        if (!res.ok) return;
        const data = (await res.json()) as { items: Product[]; total: number };
        setRemoteProducts(data.items);
        setRemoteTotal(data.total);
      } catch {
        // Ignoramos aborts al seguir escribiendo
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, categoryId]);

  const products = isFiltered ? remoteProducts : unfilteredProducts;
  const total = isFiltered ? remoteTotal : totalProducts;
  const isLoading = isFiltered && loading;

  async function loadMore() {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const params = new URLSearchParams({
        limit: String(PAGE_SIZE),
        offset: String(products.length),
      });
      if (search.trim()) params.set("q", search.trim());
      if (categoryId) params.set("categoryId", categoryId);
      const res = await fetch(`/api/catalogo/productos?${params.toString()}`);
      if (!res.ok) return;
      const data = (await res.json()) as { items: Product[]; total: number };
      const appendUnique = (prev: Product[]) => {
        const seen = new Set(prev.map((p) => p.id));
        const next = [...prev];
        for (const item of data.items) {
          if (!seen.has(item.id)) next.push(item);
        }
        return next;
      };
      if (isFiltered) {
        setRemoteProducts(appendUnique);
        setRemoteTotal(data.total);
      } else {
        setUnfilteredProducts(appendUnique);
      }
    } finally {
      setLoadingMore(false);
    }
  }

  async function toggleInCustom(productId: string) {
    if (!activeCustom) return;
    const linkId = activeCustom.productLinks[productId];

    if (linkId) {
      const result = await removeProductFromCustomCategoryAction(linkId);
      if (!result.ok) {
        onToast(result.error);
        return;
      }
      setCustom((prev) => prev.map((c) => {
        if (c.id !== activeCustom.id) return c;
        const nextLinks = { ...c.productLinks };
        delete nextLinks[productId];
        return { ...c, productLinks: nextLinks };
      }));
      return;
    }

    const result = await addProductToCustomCategoryAction(activeCustom.id, productId);
    if (!result.ok) {
      onToast(result.error);
      return;
    }
    setCustom((prev) => prev.map((c) => c.id !== activeCustom.id ? c : {
      ...c,
      productLinks: { ...c.productLinks, [productId]: result.data.linkId },
    }));
  }

  async function removeCustom(category: CustomCategory) {
    const result = await deleteCustomCategoryAction(category.id);
    if (!result.ok) {
      onToast(result.error);
      return;
    }
    setCustom((prev) => prev.filter((c) => c.id !== category.id));
    setCustomId(null);
    onToast(`Categoría «${category.name}» eliminada`);
  }

  const remaining = Math.max(0, total - products.length);
  const chip = (active: boolean) =>
    `flex min-h-9 items-center gap-1 rounded-full border px-3 text-xs font-semibold transition-colors ${
      active ? "border-verde dark:border-menta bg-verde text-white" : "border-borde dark:border-noche-borde bg-white dark:bg-superficie text-texto-suave dark:text-noche-suave hover:border-verde dark:hover:border-menta hover:text-verde dark:hover:text-menta"}`;

  return (
    <section aria-labelledby="agregar-titulo" className="appear flex flex-col rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie [animation-delay:180ms]">
      <div className="border-b border-borde dark:border-noche-borde p-4">
        <div className="flex items-center justify-between">
          <h2 id="agregar-titulo" className="font-titulo text-base font-extrabold">Agregar productos</h2>
          <span className="rounded-full bg-crema dark:bg-elevado px-2 py-0.5 text-xs font-semibold text-texto-suave dark:text-noche-suave">{items.length} en la lista</span>
        </div>
        <div className="relative mt-3">
          <label htmlFor="buscar-producto" className="sr-only">Buscar productos para agregar</label>
          <SearchIcon size={18} className="absolute left-3.5 top-[15px] text-texto-suave dark:text-noche-suave" />
          <input id="buscar-producto" type="search" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto o marca (ej.: yerba, leche, arroz)…"
            className="h-12 w-full rounded-xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie pl-10.5 pr-3.5 outline-verde dark:outline-menta focus:outline-2" />
        </div>
      </div>

      <div className="border-b border-borde dark:border-noche-borde px-4 py-3">
        {categories.length > 1 && (
          <>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-texto-suave dark:text-noche-suave">Categorías</p>
            <div className="mb-3 flex flex-wrap gap-1.5">
              <button type="button" aria-pressed={!categoryId} onClick={() => setCategoryId(null)} className={chip(!categoryId)}>Todas</button>
              {categories.map((c) => (
                <button key={c.id} type="button" aria-pressed={categoryId === c.id} onClick={() => setCategoryId(c.id)} className={chip(categoryId === c.id)}>
                  <span aria-hidden="true">{categoryIcon(c.name)}</span> {c.name}
                </button>
              ))}
            </div>
          </>
        )}

        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-texto-suave dark:text-noche-suave">Mis categorías</p>
          {allowCustomCategories && (
            <button type="button" onClick={() => setCreating(true)}
              className="flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-verde dark:text-menta hover:bg-crema dark:hover:bg-elevado">
              <PlusIcon size={14} /> Nueva
            </button>
          )}
        </div>
        {allowCustomCategories ? (
          <>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {custom.length === 0 ? (
                <p className="text-xs text-texto-suave dark:text-noche-suave">Creá una para agrupar tus productos de siempre.</p>
              ) : custom.map((c) => {
                const active = customId === c.id;
                return (
                  <span key={c.id} className={`flex min-h-9 items-center gap-1 rounded-full border pl-3 pr-1 text-xs font-semibold ${
                    active ? "border-naranja bg-naranja/10 text-naranja-texto dark:text-naranja-claro" : "border-dashed border-borde dark:border-noche-borde bg-crema/50 dark:bg-elevado/50 text-texto-suave dark:text-noche-suave"}`}>
                    <button type="button" aria-pressed={active} onClick={() => setCustomId(active ? null : c.id)} className="flex items-center gap-1 py-1.5">
                      <SparklesIcon size={13} /> {c.name} <span className="tabular-nums opacity-70">{Object.keys(c.productLinks).length}</span>
                    </button>
                    {active && (
                      <button type="button" onClick={() => removeCustom(c)} aria-label={`Eliminar categoría ${c.name}`}
                        className="grid size-7 place-items-center rounded-full hover:bg-naranja/15"><TrashIcon size={13} /></button>
                    )}
                  </span>
                );
              })}
            </div>
            {activeCustom && (
              <p className="mt-2 text-xs text-texto-suave dark:text-noche-suave">Tocá la estrella de un producto para guardarlo en «{activeCustom.name}».</p>
            )}
          </>
        ) : (
          <p className="mt-1 text-xs text-texto-suave dark:text-noche-suave">
            <Link href="/login" className="font-semibold text-verde dark:text-menta hover:underline">Iniciá sesión</Link> para crear categorías personales.
          </p>
        )}
      </div>

      <div className="max-h-[26rem] overflow-y-auto p-2">
        {isLoading ? (
          <div className="flex flex-col gap-2 p-2" aria-busy="true">
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} className="h-12 animate-pulse rounded-xl bg-crema/70 dark:bg-elevado/70" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-sm font-semibold">No encontramos productos</p>
            <p className="mt-0.5 text-xs text-texto-suave dark:text-noche-suave">Probá con otra palabra o cambiá de categoría.</p>
          </div>
        ) : (
          <>
            <ul>
              {products.map((p) => {
                const amount = amounts.get(p.id) ?? 0;
                const starred = activeCustom ? Boolean(activeCustom.productLinks[p.id]) : false;
                return (
                  <li key={p.id} className="flex items-center gap-3 rounded-xl p-2 hover:bg-crema/50 dark:hover:bg-elevado/50">
                    <ProductThumb product={p} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold">{p.name}</p>
                      <p className="truncate text-[11px] text-texto-suave dark:text-noche-suave">
                        {p.brand} · {p.unitOfMeasurement}
                        {best[p.id] !== undefined && <span className="text-verde dark:text-menta"> · desde {formatPrice(best[p.id])}</span>}
                      </p>
                    </div>
                    {activeCustom && (
                      <button type="button" onClick={() => toggleInCustom(p.id)} aria-pressed={starred}
                        aria-label={starred ? `Quitar ${p.name} de ${activeCustom.name}` : `Guardar ${p.name} en ${activeCustom.name}`}
                        className="grid size-10 shrink-0 place-items-center rounded-full border border-borde dark:border-noche-borde bg-white dark:bg-superficie hover:border-mostaza">
                        <StarIcon size={16} filled={starred} />
                      </button>
                    )}
                    <button type="button" onClick={() => onAdd(p)} aria-label={amount ? `Sumar otro ${p.name} (hay ${amount})` : `Agregar ${p.name}`}
                      className={`grid size-10 shrink-0 place-items-center rounded-full border transition-colors ${
                        amount ? "border-verde/30 dark:border-menta/30 bg-verde/10 dark:bg-menta/10 text-verde dark:text-menta" : "border-borde dark:border-noche-borde bg-white dark:bg-superficie text-texto-suave dark:text-noche-suave hover:border-verde dark:hover:border-menta hover:bg-verde hover:text-white"}`}>
                      {amount ? <span className="flex items-center gap-0.5 text-[11px] font-bold"><CheckIcon size={12} />{amount}</span> : <PlusIcon size={16} />}
                    </button>
                  </li>
                );
              })}
            </ul>
            {remaining > 0 && (
              <div className="mt-2 flex flex-col items-center gap-1.5 border-t border-borde/70 dark:border-noche-borde/70 px-3 py-3 text-center">
                <p className="text-xs text-texto-suave dark:text-noche-suave">
                  Mostrando {products.length} de {total.toLocaleString("es-AR")} productos. Usá el buscador para encontrar más rápido.
                </p>
                <button type="button" onClick={loadMore} disabled={loadingMore}
                  className="h-9 rounded-lg border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-3 text-xs font-semibold text-verde dark:text-menta hover:bg-crema dark:hover:bg-elevado disabled:opacity-60">
                  {loadingMore ? "Cargando…" : `Mostrar ${Math.min(PAGE_SIZE, remaining)} más`}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {(search || categoryId || customId) && (
        <div className="border-t border-borde dark:border-noche-borde px-4 py-2">
          <button type="button" onClick={() => { setSearch(""); setCategoryId(null); setCustomId(null); }}
            className="flex h-9 items-center gap-1 text-xs font-semibold text-texto-suave dark:text-noche-suave hover:text-texto dark:hover:text-noche-texto">
            <CloseIcon size={14} /> Limpiar filtros
          </button>
        </div>
      )}

      {allowCustomCategories && (
        <NewCustomCategoryModal open={creating} existing={custom} onClose={() => setCreating(false)}
          onCreate={async (name) => {
            const result = await createCustomCategoryAction(name);
            if (!result.ok) return result.error;
            const category: CustomCategory = { id: result.data.id, name: result.data.name, productLinks: {} };
            setCustom((prev) => [...prev, category]);
            setCustomId(category.id);
            setCreating(false);
            onToast(`Categoría «${category.name}» creada`);
            return null;
          }} />
      )}
    </section>
  );
}

function NewCustomCategoryModal({ open, existing, onClose, onCreate }: {
  open: boolean; existing: CustomCategory[]; onClose: () => void; onCreate: (name: string) => Promise<string | null>;
}) {
  const ids = useId();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) { setName(""); setError(null); setPending(false); }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (pending) return;
    const value = name.trim();
    if (value.length < 3) return setError("Usá al menos 3 caracteres.");
    if (value.length > 50) return setError("Máximo 50 caracteres.");
    if (existing.some((c) => c.name.toLowerCase() === value.toLowerCase())) return setError("Ya tenés una categoría con ese nombre.");
    setPending(true);
    const err = await onCreate(value);
    setPending(false);
    if (err) setError(err);
  }

  return (
    <Modal open={open} onClose={onClose} labelledBy={`${ids}-titulo`}>
      <h2 id={`${ids}-titulo`} className="font-titulo text-[22px] font-extrabold">Nueva categoría personal</h2>
      <p className="text-sm text-texto-suave dark:text-noche-suave">Agrupá lo que comprás siempre, como «Merienda» o «Feria del barrio».</p>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field id={`${ids}-nombre`} label="Nombre de la categoría" error={error}>
          <input id={`${ids}-nombre`} value={name} maxLength={50} autoFocus placeholder="Ej.: Desayuno de los chicos"
            onChange={(e) => { setName(e.target.value); setError(null); }}
            aria-invalid={!!error || undefined} aria-describedby={error ? `${ids}-nombre-error` : undefined}
            className="h-12 w-full rounded-xl border border-borde dark:border-noche-borde px-3.5 outline-verde dark:outline-menta focus:outline-2 aria-invalid:border-naranja" />
        </Field>
        <ModalButtons onCancel={onClose} submitLabel={pending ? "Creando…" : "Crear categoría"} pending={pending} />
      </form>
    </Modal>
  );
}
