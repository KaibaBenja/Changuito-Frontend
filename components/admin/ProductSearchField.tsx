"use client";

import { useEffect, useId, useState } from "react";
import type { Product } from "@/lib/catalogo";
import { useFieldError } from "./FormDialog";

/**
 * Buscador de producto para cargar precios. El catálogo tiene decenas de miles de productos,
 * así que no se arma un desplegable: se busca por servidor (/api/catalogo/productos) mientras se escribe.
 */
export function ProductSearchField({ name = "productId", label = "Producto" }: {
  name?: string; label?: string;
}) {
  const id = useId();
  const error = useFieldError(name);
  const [text, setText] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [selected, setSelected] = useState<Product | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = text.trim();
    if (selected || q.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/catalogo/productos?q=${encodeURIComponent(q)}&limit=8`, { signal: controller.signal });
        const data = (await res.json()) as { items?: Product[] };
        setResults(data.items ?? []);
      } catch {
        // búsqueda cancelada o sin conexión: se deja la lista como estaba
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [text, selected]);

  // Con menos de 2 letras no se muestran resultados viejos
  const visible = !selected && text.trim().length >= 2 ? results : [];

  return (
    <div className="flex flex-col gap-1.5 sm:col-span-2">
      <label htmlFor={id} className="text-[13px] font-semibold">{label}</label>
      <input type="hidden" name={name} value={selected?.id ?? ""} />

      {selected ? (
        <div className="flex min-h-11 items-center justify-between gap-3 rounded-[10px] border border-borde dark:border-noche-borde bg-crema/60 dark:bg-elevado/60 px-3 py-2 text-sm">
          <span><strong>{selected.name}</strong> <span className="text-texto-suave dark:text-noche-suave">· {selected.brand}</span></span>
          <button type="button" onClick={() => { setSelected(null); setText(""); }} className="text-[13px] font-semibold text-verde dark:text-menta underline">Cambiar</button>
        </div>
      ) : (
        <>
          <input
            id={id} type="search" value={text} onChange={(e) => setText(e.target.value)}
            placeholder="Escribí al menos 2 letras del producto o la marca…" autoComplete="off"
            aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : `${id}-estado`}
            className="h-11 w-full rounded-[10px] border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-verde dark:focus-visible:outline-menta aria-[invalid=true]:border-naranja-texto"
          />
          <div id={`${id}-estado`} role="status" className="sr-only">
            {loading ? "Buscando…" : visible.length ? `${visible.length} resultados` : ""}
          </div>
          {visible.length > 0 && (
            <ul className="max-h-52 overflow-y-auto rounded-[10px] border border-borde dark:border-noche-borde bg-white dark:bg-superficie text-sm">
              {visible.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => setSelected(p)}
                    className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-crema dark:hover:bg-elevado">
                    <span className="font-medium">{p.name}</span>
                    <span className="shrink-0 text-xs text-texto-suave dark:text-noche-suave">{p.brand}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {!loading && text.trim().length >= 2 && visible.length === 0 && (
            <span className="text-xs text-texto-suave dark:text-noche-suave">No encontramos productos con esa búsqueda.</span>
          )}
        </>
      )}
      {error && <span id={`${id}-error`} className="text-xs font-medium text-naranja-texto dark:text-naranja-claro">{error}</span>}
    </div>
  );
}
