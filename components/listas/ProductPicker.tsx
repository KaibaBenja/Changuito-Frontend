"use client";

import { useDeferredValue, useId, useState, type FormEvent } from "react";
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
import { formatPrice, normalizeText as normalize } from "@/lib/format";
import type { ShoppingListItem } from "@/lib/listas";

export function ProductPicker({ products, categories, initialCustomCategories = [], best, items, onAdd, onToast }: {
  products: Product[];
  categories: Category[];
  initialCustomCategories?: CustomCategory[];
  best: Record<string, number>;
  items: ShoppingListItem[];
  onAdd: (productId: string) => void;
  onToast: (message: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [custom, setCustom] = useState<CustomCategory[]>(initialCustomCategories);
  const [customId, setCustomId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const deferredSearch = useDeferredValue(search);
  const q = normalize(deferredSearch.trim());
  const activeCustom = custom.find((c) => c.id === customId) ?? null;
  const amounts = new Map(items.map((i) => [i.productId, i.amount]));

  const visible = products.filter((p) =>
    (!categoryId || p.categoryId === categoryId) &&
    (!q || normalize(`${p.name} ${p.brand}`).includes(q)));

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

  const chip = (active: boolean) =>
    `flex min-h-9 items-center gap-1 rounded-full border px-3 text-xs font-semibold transition-colors ${
      active ? "border-verde bg-verde text-white" : "border-borde dark:border-noche-borde bg-white dark:bg-superficie text-texto-suave dark:text-noche-suave hover:border-verde dark:hover:border-menta hover:text-verde dark:hover:text-menta"}`;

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
            placeholder="Buscar producto o marca…"
            className="h-12 w-full rounded-xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie pl-10.5 pr-3.5 outline-verde focus:outline-2" />
        </div>
      </div>

      <div className="border-b border-borde dark:border-noche-borde px-4 py-3">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-texto-suave dark:text-noche-suave">Categorías</p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" aria-pressed={!categoryId} onClick={() => setCategoryId(null)} className={chip(!categoryId)}>Todas</button>
          {categories.map((c) => (
            <button key={c.id} type="button" aria-pressed={categoryId === c.id} onClick={() => setCategoryId(c.id)} className={chip(categoryId === c.id)}>
              <span aria-hidden="true">{categoryIcon(c.name)}</span> {c.name}
            </button>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-texto-suave dark:text-noche-suave">Mis categorías</p>
          <button type="button" onClick={() => setCreating(true)}
            className="flex h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-verde dark:text-menta hover:bg-crema dark:hover:bg-elevado">
            <PlusIcon size={14} /> Nueva
          </button>
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {custom.length === 0 ? (
            <p className="text-xs text-texto-suave dark:text-noche-suave">Creá una para agrupar tus productos de siempre.</p>
          ) : custom.map((c) => {
            const active = customId === c.id;
            return (
              <span key={c.id} className={`flex min-h-9 items-center gap-1 rounded-full border pl-3 pr-1 text-xs font-semibold ${
                active ? "border-naranja bg-naranja/10 text-naranja-texto dark:text-naranja-claro" : "border-dashed border-borde dark:border-noche-borde bg-crema/50 dark:bg-elevado text-texto-suave dark:text-noche-suave"}`}>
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
      </div>

      <div className="max-h-[26rem] overflow-y-auto p-2">
        {visible.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-sm font-semibold">No encontramos productos</p>
            <p className="mt-0.5 text-xs text-texto-suave dark:text-noche-suave">Probá con otra palabra o cambiá de categoría.</p>
          </div>
        ) : (
          <ul>
            {visible.map((p) => {
              const amount = amounts.get(p.id) ?? 0;
              const starred = activeCustom ? Boolean(activeCustom.productLinks[p.id]) : false;
              return (
                <li key={p.id} className="flex items-center gap-3 rounded-xl p-2 hover:bg-crema/50 dark:hover:bg-elevado">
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
                  <button type="button" onClick={() => onAdd(p.id)} aria-label={amount ? `Sumar otro ${p.name} (hay ${amount})` : `Agregar ${p.name}`}
                    className={`grid size-10 shrink-0 place-items-center rounded-full border transition-colors ${
                      amount ? "border-verde/30 bg-verde/10 text-verde dark:text-menta" : "border-borde dark:border-noche-borde bg-white dark:bg-superficie text-texto-suave dark:text-noche-suave hover:border-verde dark:hover:border-menta hover:bg-verde hover:text-white"}`}>
                    {amount ? <span className="flex items-center gap-0.5 text-[11px] font-bold"><CheckIcon size={12} />{amount}</span> : <PlusIcon size={16} />}
                  </button>
                </li>
              );
            })}
          </ul>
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
            className="h-12 w-full rounded-xl border border-borde dark:border-noche-borde px-3.5 outline-verde focus:outline-2 aria-invalid:border-naranja dark:aria-invalid:border-naranja" />
        </Field>
        <ModalButtons onCancel={onClose} submitLabel={pending ? "Creando…" : "Crear categoría"} pending={pending} />
      </form>
    </Modal>
  );
}
