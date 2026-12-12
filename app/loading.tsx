export default function Loading() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 py-20" role="status">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-borde dark:border-noche-borde border-t-verde" />
      <p className="text-texto-suave dark:text-noche-suave">Cargando…</p>
    </main>
  );
}