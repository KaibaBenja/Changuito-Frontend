"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";

export type FilterOption = { value: string; label: string };

/**
 * Buscador y filtros de las tablas. Guardan todo en la URL (?q=…&f=…), así que la
 * búsqueda se mantiene al recargar, al paginar y se puede compartir el link.
 * Con más de 7 opciones el filtro pasa de botones a un desplegable.
 */
export function Toolbar({ placeholder, filters, filterLabel = "Filtrar" }: {
  placeholder: string;
  filters?: FilterOption[];
  filterLabel?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const searchId = useId();

  const currentQuery = params.get("q") ?? "";
  const currentFilter = params.get("f") ?? "";
  const [text, setText] = useState(currentQuery);
  // Última búsqueda que mandó este campo a la URL: sirve para distinguirla de un cambio externo
  const [pushed, setPushed] = useState(currentQuery);
  const [seen, setSeen] = useState(currentQuery);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Si la URL cambia por otro lado (por ejemplo, el botón "atrás"), el campo la sigue
  if (currentQuery !== seen) {
    setSeen(currentQuery);
    if (currentQuery !== pushed) {
      setText(currentQuery);
      setPushed(currentQuery);
    }
  }
  useEffect(() => () => clearTimeout(timer.current), []);

  function update(next: { q?: string; f?: string }) {
    const query = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value) query.set(key, value);
      else query.delete(key);
    }
    query.delete("page"); // al cambiar la búsqueda o el filtro se vuelve a la página 1
    const qs = query.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  function onSearch(value: string) {
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setPushed(value.trim());
      update({ q: value.trim() });
    }, 300);
  }

  const options: FilterOption[] = [{ value: "", label: "Todos" }, ...(filters ?? [])];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3" aria-busy={pending}>
      <div className="min-w-[220px] max-w-[360px] flex-1 basis-64">
        <label htmlFor={searchId} className="sr-only">Buscar</label>
        <input
          id={searchId}
          type="search"
          value={text}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={placeholder}
          className="h-11 w-full rounded-[10px] border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-3 text-sm placeholder:text-texto-suave/70 dark:placeholder:text-noche-suave/70 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-verde dark:focus-visible:outline-menta"
        />
      </div>

      {filters && filters.length > 0 && (options.length > 8 ? (
        <div className="flex items-center gap-2">
          <label htmlFor={`${searchId}-f`} className="text-[13px] font-semibold">{filterLabel}</label>
          <select
            id={`${searchId}-f`}
            value={currentFilter}
            onChange={(e) => update({ f: e.target.value })}
            className="h-11 max-w-56 rounded-[10px] border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-verde dark:focus-visible:outline-menta"
          >
            {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      ) : (
        <div role="group" aria-label={filterLabel} className="flex flex-wrap gap-1.5">
          {options.map((o) => {
            const on = o.value === currentFilter;
            return (
              <button
                key={o.value || "todos"}
                type="button"
                aria-pressed={on}
                onClick={() => update({ f: o.value })}
                className={`h-9 rounded-full px-3 text-[13px] transition-colors ${
                  on ? "bg-verde font-semibold text-white" : "border border-borde dark:border-noche-borde bg-white dark:bg-superficie font-medium hover:bg-crema dark:hover:bg-elevado"
                }`}
              >
                {o.label}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
