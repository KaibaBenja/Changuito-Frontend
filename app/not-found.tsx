import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-20 text-center">
      <span className="font-titulo text-6xl font-extrabold text-mostaza">404</span>
      <h1 className="font-titulo text-2xl font-extrabold">Esta página no está en la góndola</h1>
      <p className="max-w-md text-texto-suave dark:text-noche-suave">
        Puede que la dirección esté mal escrita o que la página ya no exista.
      </p>
      <Link
        href="/listas"
        className="flex h-12 items-center rounded-xl bg-verde px-6 font-bold text-white transition-colors hover:bg-verde-oscuro"
      >
        Volver a mis listas
      </Link>
    </main>
  );
}