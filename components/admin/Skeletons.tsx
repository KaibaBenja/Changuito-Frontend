/** Esqueleto mientras carga una sección (mantiene el título y reserva el lugar de la tabla). */
export function SectionSkeleton({ title }: { title: string }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold uppercase tracking-[.05em] text-texto-suave dark:text-noche-suave">Panel de administración</span>
        <h1 className="font-titulo text-[28px] font-extrabold leading-tight">{title}</h1>
      </div>
      <div role="status" aria-label="Cargando" className="flex animate-pulse flex-col gap-3 rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-5">
        <span className="h-11 w-72 max-w-full rounded-[10px] bg-crema dark:bg-elevado" />
        {Array.from({ length: 6 }, (_, i) => <span key={i} className="h-10 rounded bg-crema/70 dark:bg-elevado/70" />)}
      </div>
    </div>
  );
}

export function KpiSkeleton() {
  return (
    <div aria-busy="true" role="status" aria-label="Cargando" className="flex animate-pulse flex-col gap-5">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3.5">
        {Array.from({ length: 4 }, (_, i) => <span key={i} className="h-[104px] rounded-[14px] border border-borde dark:border-noche-borde bg-white dark:bg-superficie" />)}
      </div>
      <span className="h-72 rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie" />
    </div>
  );
}
