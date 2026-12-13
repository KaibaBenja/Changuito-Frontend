"use client";

import Link from "next/link";
import { Suspense, useEffect, useId, useState, type CSSProperties, type FormEvent } from "react";
import { createListAction, deleteListAction } from "@/app/listas/actions";
import { Changuito } from "@/components/auth/Changuito";
import { useUser } from "@/components/providers/UserProvider";
import { Modal } from "@/components/ui/Modal";
import { formatPrice, formatRelativeDate, validatePrice } from "@/lib/format";
import type { ShoppingListSummary } from "@/lib/listas";

const CELEBRATION_MS = 1100;
const REMOVE_MS = 260;

export function ListsView({ initialLists }: { initialLists: ShoppingListSummary[] }) {
  const [lists, setLists] = useState(initialLists);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState<ShoppingListSummary | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const visible = lists.filter((l) => !q || l.nameList.toLowerCase().includes(q));
  const countText = visible.length === 1 ? "1 lista" : `${visible.length} listas`;

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  function handleCreated(list: ShoppingListSummary) {
    setCreating(false);
    setQuery("");
    setLists((prev) => [list, ...prev]);
    setToast(`Lista «${list.nameList}» creada`);
  }

  async function confirmDelete() {
    if (!toDelete) return;
    const { id, nameList } = toDelete;
    setToDelete(null);
    setRemovingId(id);

    const result = await deleteListAction(id);
    if (!result.ok) {
      setRemovingId(null);
      setToast(result.error);
      return;
    }

    setTimeout(() => {
      setLists((prev) => prev.filter((l) => l.id !== id));
      setRemovingId(null);
      setToast(`Lista «${nameList}» eliminada`);
    }, REMOVE_MS);
  }

  return (
    <>
      <div className="appear flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <Suspense fallback={<span className="h-[22px]" />}>
            <Greeting />
          </Suspense>
          <h1 className="font-titulo text-[32px] font-extrabold leading-tight">Mis listas de compras</h1>
        </div>
        <button type="button" onClick={() => setCreating(true)}
          className="btn-pop flex h-12.5 items-center gap-2 rounded-xl bg-verde px-5.5 font-bold text-white transition-colors hover:bg-verde-oscuro">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"
            strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          Crear nueva lista
        </button>
      </div>

      <div className="appear flex flex-wrap items-center gap-3 [animation-delay:60ms]">
        <div className="relative max-w-[480px] flex-[1_1_320px]">
          <label htmlFor="buscar-listas" className="sr-only">Buscar en mis listas</label>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#56625A" strokeWidth="2"
            strokeLinecap="round" aria-hidden="true" className="absolute left-3.5 top-[15px]">
            <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
          </svg>
          <input id="buscar-listas" type="search" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar en mis listas…"
            className="h-12 w-full rounded-xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie pl-10.5 pr-3.5 outline-verde dark:outline-menta focus:outline-2" />
        </div>
        <span className="text-sm text-texto-suave dark:text-noche-suave" aria-live="polite">{countText}</span>
      </div>

      {visible.length > 0 ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
          {visible.map((list, i) => (
            <ListCard key={list.id} list={list} index={i} removing={removingId === list.id}
              onDelete={() => setToDelete(list)} />
          ))}
        </ul>
      ) : (
        <EmptyState searching={q !== ""} onCreate={() => setCreating(true)} />
      )}

      <CreateListModal open={creating} existing={lists} onClose={() => setCreating(false)} onCreated={handleCreated} />

      <Modal open={toDelete !== null} onClose={() => setToDelete(null)} labelledBy="eliminar-titulo" role="alertdialog">
        <Changuito state="private" className="mx-auto h-auto w-24" />
        <h2 id="eliminar-titulo" className="font-titulo text-xl font-extrabold">¿Eliminar «{toDelete?.nameList}»?</h2>
        <p className="leading-relaxed text-texto-suave dark:text-noche-suave">
          La lista y sus productos dejarán de verse. Esta acción no se puede deshacer desde la app.
        </p>
        <div className="flex flex-wrap justify-end gap-2.5">
          <button type="button" onClick={() => setToDelete(null)}
            className="h-11.5 rounded-[10px] border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-4.5 text-sm font-semibold hover:bg-crema dark:hover:bg-elevado">
            Cancelar
          </button>
          <button type="button" onClick={confirmDelete}
            className="h-11.5 rounded-[10px] bg-naranja-texto px-4.5 text-sm font-bold text-white hover:brightness-90">
            Eliminar lista
          </button>
        </div>
      </Modal>

      {toast && (
        <div role="status" className="toast fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] left-1/2 w-max max-w-[calc(100vw-2rem)] md:bottom-6 md:max-w-md z-50 flex items-center gap-2.5 rounded-xl bg-texto dark:bg-sombra px-4.5 py-3.5 text-sm text-white shadow-lg">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#E7B466" strokeWidth="2.4"
            strokeLinecap="round" aria-hidden="true" className="shrink-0"><path d="m5 12 5 5 9-10" /></svg>
          {toast}
        </div>
      )}
    </>
  );
}

function Greeting() {
  const user = useUser();
  return <span className="text-[15px] text-texto-suave dark:text-noche-suave">{user ? `Hola, ${user.name}` : "Hola"}</span>;
}

function ListCard({ list, index, removing, onDelete }: {
  list: ShoppingListSummary; index: number; removing: boolean; onDelete: () => void;
}) {
  return (
    <li className={`list-card ${removing ? "list-card-out" : ""}`} style={{ "--i": index } as CSSProperties}>
      <article className="flex h-full flex-col gap-3.5 rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-5">
        <div className="flex items-start justify-between gap-2">
          <span className="list-card-icon grid size-11 shrink-0 place-items-center rounded-xl bg-crema dark:bg-elevado">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#085A2E" strokeWidth="2"
              strokeLinecap="round" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /></svg>
          </span>
          <span className="rounded-md bg-mostaza px-2 py-1 text-xs font-semibold text-[#3A2A08]">
            Ref. {formatPrice(list.referencePrice)}
          </span>
        </div>
        <div className="flex flex-col gap-1">
          <h2 className="font-titulo text-[19px] font-extrabold leading-tight">{list.nameList}</h2>
          <p className="text-[13px] text-texto-suave dark:text-noche-suave">
            {list.itemsCount} {list.itemsCount === 1 ? "artículo" : "artículos"} · Modificada {formatRelativeDate(list.lastModifiedAt)}
          </p>
        </div>
        <div className="mt-auto flex gap-2">
          <Link href={`/listas/${list.id}`}
            className="flex h-11 flex-1 items-center justify-center rounded-[10px] bg-verde text-sm font-semibold text-white transition-colors hover:bg-verde-oscuro">
            Abrir lista
          </Link>
          <Link href={`/listas/${list.id}`} aria-label={`Editar ${list.nameList}`}
            className="grid size-11 place-items-center rounded-[10px] border border-borde dark:border-noche-borde hover:bg-crema dark:hover:bg-elevado">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#085A2E" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z" /></svg>
          </Link>
          <button type="button" onClick={onDelete} aria-label={`Eliminar ${list.nameList}`}
            className="grid size-11 place-items-center rounded-[10px] border border-borde dark:border-noche-borde bg-white dark:bg-superficie hover:bg-crema dark:hover:bg-elevado">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#A9461A" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
          </button>
        </div>
      </article>
    </li>
  );
}

function EmptyState({ searching, onCreate }: { searching: boolean; onCreate: () => void }) {
  return (
    <div className="appear flex flex-col items-center gap-2.5 rounded-2xl border border-dashed border-[#C9B79F] dark:border-noche-borde bg-white dark:bg-superficie px-6 py-10 text-center">
      <Changuito state="idle" className="h-auto w-32" />
      <p className="text-[17px] font-bold">{searching ? "No hay listas para mostrar" : "Todavía no tenés listas"}</p>
      <p className="text-sm text-texto-suave dark:text-noche-suave">
        {searching ? "Probá con otra búsqueda o creá una lista nueva." : "Creá tu primera lista y empezá a comparar precios."}
      </p>
      {!searching && (
        <button type="button" onClick={onCreate}
          className="mt-2 h-11 rounded-[10px] bg-verde px-5 text-sm font-bold text-white hover:bg-verde-oscuro">
          Crear mi primera lista
        </button>
      )}
    </div>
  );
}

function CreateListModal({ open, existing, onClose, onCreated }: {
  open: boolean;
  existing: ShoppingListSummary[];
  onClose: () => void;
  onCreated: (list: ShoppingListSummary) => void;
}) {
  const ids = useId();
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [errors, setErrors] = useState<{ name?: string; price?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  // Formulario limpio cada vez que se abre
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setName("");
      setPrice("");
      setErrors({});
      setSaving(false);
      setDone(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (saving || done) return;

    // Mismas reglas que el backend: nombre obligatorio (máx. 100), único por usuario; precio decimal(18,2) >= 0
    const nameList = name.trim();
    const parsedPrice = validatePrice(price, { allowZero: true, requiredMessage: "Ingresá un precio de referencia." });
    const next: typeof errors = {};
    if (!nameList) next.name = "Ingresá un nombre.";
    else if (nameList.length > 100) next.name = "Máximo 100 caracteres.";
    else if (existing.some((l) => l.nameList.toLowerCase() === nameList.toLowerCase())) next.name = "Ya tenés una lista con ese nombre.";
    if (parsedPrice.error) next.price = parsedPrice.error;
    setErrors(next);
    if (Object.keys(next).length > 0 || parsedPrice.value === null) return;

    setSaving(true);
    const result = await createListAction(nameList, parsedPrice.value);
    if (!result.ok) {
      setSaving(false);
      if (result.fieldErrors?.name) setErrors({ name: result.fieldErrors.name });
      else setErrors({ form: result.error });
      return;
    }

    setSaving(false);
    setDone(true);
    setTimeout(() => {
      if (result.data) onCreated(result.data);
    }, CELEBRATION_MS);
  }

  return (
    <Modal open={open} onClose={onClose} labelledBy={`${ids}-titulo`}>
      <Changuito state={done ? "happy" : "idle"} className="mx-auto h-auto w-24" />
      <h2 id={`${ids}-titulo`} className="font-titulo text-[22px] font-extrabold">Nueva lista</h2>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${ids}-nombre`} className="text-[13px] font-semibold">Nombre de la lista</label>
          <input id={`${ids}-nombre`} value={name} onChange={(e) => setName(e.target.value)} maxLength={100}
            placeholder="Ej.: Cena familiar" autoFocus aria-invalid={!!errors.name || undefined}
            aria-describedby={errors.name ? `${ids}-nombre-error` : undefined}
            className="h-12 rounded-xl border border-borde dark:border-noche-borde px-3.5 outline-verde dark:outline-menta focus:outline-2 aria-invalid:border-naranja" />
          {errors.name && <span id={`${ids}-nombre-error`} className="text-xs font-medium text-naranja-texto dark:text-naranja-claro">{errors.name}</span>}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${ids}-precio`} className="text-[13px] font-semibold">Precio de referencia</label>
          <input id={`${ids}-precio`} value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal"
            placeholder="$ 0" aria-invalid={!!errors.price || undefined}
            aria-describedby={errors.price ? `${ids}-precio-error` : `${ids}-precio-ayuda`}
            className="h-12 rounded-xl border border-borde dark:border-noche-borde px-3.5 outline-verde dark:outline-menta focus:outline-2 aria-invalid:border-naranja" />
          {errors.price
            ? <span id={`${ids}-precio-error`} className="text-xs font-medium text-naranja-texto dark:text-naranja-claro">{errors.price}</span>
            : <span id={`${ids}-precio-ayuda`} className="text-xs text-texto-suave dark:text-noche-suave">Cuánto esperás gastar. Te sirve para comparar.</span>}
        </div>
        {errors.form && <p role="alert" className="text-xs font-medium text-naranja-texto dark:text-naranja-claro">{errors.form}</p>}
        <div className="flex flex-wrap justify-end gap-2.5">
          <button type="button" onClick={onClose} disabled={saving}
            className="h-11.5 rounded-[10px] border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-4.5 text-sm font-semibold hover:bg-crema dark:hover:bg-elevado disabled:opacity-70">
            Cancelar
          </button>
          <button type="submit" disabled={saving || done}
            className="h-11.5 rounded-[10px] bg-verde px-4.5 text-sm font-bold text-white hover:bg-verde-oscuro disabled:opacity-70">
            {done ? "¡Lista creada!" : saving ? "Creando…" : "Crear lista"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
