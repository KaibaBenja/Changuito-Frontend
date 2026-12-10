"use client";

import { useState, useTransition, type FormEvent } from "react";
import { publishBatch, saveDraft } from "@/app/actions/borradores";
import { inputClass } from "@/components/admin/shared";
import { Toast, useToast } from "@/components/ui/Toast";
import { formatPrice, normalizeText, parsePrice, plural } from "@/lib/format";

type Row = { id: string; product: string; retail: string; value: number; draft: number | null };

const PAGE = 30;

export function PricesAdmin({ rows }: { rows: Row[] }) {
  const [query, setQuery] = useState("");
  const [onlyDrafts, setOnlyDrafts] = useState(false);
  const [pending, startTransition] = useTransition();
  const [toast, showToast] = useToast();

  const drafts = rows.filter((r) => r.draft !== null).length;
  const q = normalizeText(query.trim());
  const matches = rows.filter((r) =>
    (!onlyDrafts || r.draft !== null) && (!q || normalizeText(`${r.product} ${r.retail}`).includes(q)));

  function run(action: () => Promise<{ ok: boolean; message?: string }>, success: string) {
    startTransition(async () => {
      const result = await action().catch(() => ({ ok: false, message: undefined }));
      showToast(result.ok ? success : (result.message ?? "No se pudo guardar. Probá de nuevo."));
    });
  }

  return (
    <>
      <div className="appear flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-texto-suave dark:text-noche-suave">Panel de administración</p>
          <h1 className="font-titulo text-[32px] font-extrabold leading-tight">Carga de precios</h1>
        </div>
        <button type="button" disabled={pending || drafts === 0}
          onClick={() => run(publishBatch, `Tanda publicada: ${plural(drafts, "precio", "precios")}`)}
          className="btn-pop h-11.5 rounded-xl bg-verde px-4.5 text-sm font-bold text-white hover:bg-verde-oscuro disabled:opacity-50">
          {pending ? "Guardando…" : `Publicar tanda (${drafts})`}
        </button>
      </div>

      <section aria-label="Precios" className="appear rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-5">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex-[1_1_220px] sm:max-w-sm">
            <span className="sr-only">Buscar producto o comercio</span>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar producto o comercio…" className={inputClass} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={onlyDrafts} onChange={(e) => setOnlyDrafts(e.target.checked)} className="size-4 accent-verde" />
            Solo borradores
          </label>
        </div>
        <p className="mt-3 text-sm text-texto-suave dark:text-noche-suave">
          Los borradores no se ven en la app hasta publicar la tanda.
          {matches.length > PAGE && ` Se muestran ${PAGE} de ${matches.length}: usá el buscador.`}
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-xs text-texto-suave dark:text-noche-suave">
              <tr className="border-b border-borde dark:border-noche-borde">
                {["Producto", "Comercio", "Publicado", "Borrador"].map((h) => (
                  <th key={h} scope="col" className="px-2 py-2 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-borde dark:divide-noche-borde">
              {matches.slice(0, PAGE).map((row) => (
                <tr key={row.id}>
                  <th scope="row" className="px-2 py-2 font-bold">{row.product}</th>
                  <td className="px-2 py-2 text-texto-suave dark:text-noche-suave">{row.retail}</td>
                  <td className="px-2 py-2 tabular-nums">{formatPrice(row.value)}</td>
                  <td className="px-2 py-2">
                    <DraftCell key={`${row.id}-${row.draft}`} row={row} pending={pending}
                      onSave={(value) => run(() => saveDraft(row.id, value), value === null ? "Borrador descartado" : "Borrador guardado")}
                      onInvalid={() => showToast("Ingresá un precio mayor a 0.")} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {matches.length === 0 && <p className="py-10 text-center text-sm text-texto-suave dark:text-noche-suave">No hay precios para mostrar.</p>}
      </section>
      <Toast message={toast} />
    </>
  );
}

function DraftCell({ row, pending, onSave, onInvalid }: {
  row: Row;
  pending: boolean;
  onSave: (value: number | null) => void;
  onInvalid: () => void;
}) {
  const [text, setText] = useState(row.draft === null ? "" : String(row.draft));
  const name = `${row.product} en ${row.retail}`;

  function submit(e: FormEvent) {
    e.preventDefault();
    const value = parsePrice(text);
    if (Number.isNaN(value) || value <= 0) return onInvalid();
    onSave(value);
  }

  return (
    <form onSubmit={submit} noValidate className="flex items-center gap-2">
      <input value={text} onChange={(e) => setText(e.target.value)} inputMode="decimal" placeholder="$"
        aria-label={`Nuevo precio de ${name}`}
        className={`h-9 w-28 rounded-[10px] border px-3 tabular-nums outline-verde focus:outline-2 ${
          row.draft === null ? "border-borde dark:border-noche-borde" : "border-mostaza bg-mostaza/20"}`} />
      <button type="submit" disabled={pending || !text} aria-label={`Guardar borrador de ${name}`}
        className="h-9 rounded-[10px] border border-borde dark:border-noche-borde px-3 text-xs font-bold text-verde dark:text-menta hover:bg-crema dark:hover:bg-elevado disabled:opacity-50">Guardar</button>
      {row.draft !== null && (
        <button type="button" disabled={pending} onClick={() => onSave(null)} aria-label={`Descartar borrador de ${name}`}
          className="h-9 rounded-[10px] px-2 text-xs font-bold text-naranja-texto dark:text-naranja-claro hover:bg-naranja/10">Descartar</button>
      )}
    </form>
  );
}
