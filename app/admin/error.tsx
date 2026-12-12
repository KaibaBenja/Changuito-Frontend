"use client";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section role="alert" className="rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-6">
      <h1 className="font-titulo text-xl font-extrabold text-naranja-texto dark:text-naranja-claro">No pudimos cargar esta sección</h1>
      <p className="mt-1 text-sm text-texto-suave dark:text-noche-suave">
        {error.message.length < 200 ? error.message : "Ocurrió un error inesperado. Probá de nuevo."}
      </p>
      <button type="button" onClick={reset}
        className="mt-4 inline-flex h-11 items-center rounded-[10px] bg-verde px-4 text-sm font-bold text-white hover:bg-verde-oscuro">
        Reintentar
      </button>
    </section>
  );
}
