import Link from "next/link";
import LoginForm from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <main className="flex flex-1 flex-wrap">
      <section className="flex flex-[1_1_420px] flex-col justify-between gap-10 bg-verde p-10 text-crema sm:p-14">
        <span className="font-titulo text-2xl font-extrabold">Changuito</span>
        <div className="flex max-w-md flex-col gap-5">
          <h1 className="font-titulo text-4xl font-extrabold leading-tight">Armá tu lista. Compará. Ahorrá.</h1>
          <p className="text-lg leading-relaxed">
            Descubrí en qué supermercado de Corrientes te sale más barata tu compra completa.
          </p>
        </div>
        <span className="text-sm text-mostaza">Bootcamp 2026 · Proyecto final</span>
      </section>

      <section className="flex flex-[1_1_420px] items-center justify-center px-6 py-12">
        <div className="flex w-full max-w-md flex-col gap-5 rounded-2xl border border-borde bg-white p-8">
          <div className="flex flex-col gap-1">
            <h2 className="font-titulo text-2xl font-extrabold">Iniciar sesión</h2>
            <p className="text-sm text-texto-suave">Ingresá para ver tus listas de compras.</p>
          </div>
          <LoginForm />
          <hr className="border-borde" />
          <p className="text-center text-sm text-texto-suave">
            ¿Sos nuevo en Changuito?{" "}
            <Link href="/register" className="font-bold text-verde hover:underline">Registrate</Link>
          </p>
        </div>
      </section>
    </main>
  );
}