import Link from "next/link";

/** Paginación por URL (?page=2) que conserva la búsqueda y el filtro. */
export function Pagination({ page, totalPages, total, basePath, params }: {
  page: number;
  totalPages: number;
  total: number;
  basePath: string;
  params: { q?: string; f?: string };
}) {
  if (total === 0) return null;

  const href = (target: number) => {
    const query = new URLSearchParams();
    if (params.q) query.set("q", params.q);
    if (params.f) query.set("f", params.f);
    if (target > 1) query.set("page", String(target));
    const qs = query.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const link = "inline-flex h-9 items-center rounded-lg border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-3 text-[13px] font-semibold text-verde dark:text-menta hover:bg-crema dark:hover:bg-elevado";
  const off = "inline-flex h-9 items-center rounded-lg border border-borde dark:border-noche-borde px-3 text-[13px] font-semibold text-texto-suave/60 dark:text-noche-suave/60";

  return (
    <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-3 text-sm text-texto-suave dark:text-noche-suave">
      <span>{total} {total === 1 ? "resultado" : "resultados"} · página {page} de {totalPages}</span>
      <div className="flex gap-2">
        {page > 1
          ? <Link href={href(page - 1)} className={link} scroll={false}>← Anterior</Link>
          : <span aria-disabled="true" className={off}>← Anterior</span>}
        {page < totalPages
          ? <Link href={href(page + 1)} className={link} scroll={false}>Siguiente →</Link>
          : <span aria-disabled="true" className={off}>Siguiente →</span>}
      </div>
    </nav>
  );
}
