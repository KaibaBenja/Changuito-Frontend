import { Suspense, type CSSProperties } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Changuito } from "@/components/auth/Changuito";
import {
  ArrowRightIcon,
  BasketIcon,
  MapPinIcon,
  SparklesIcon,
  StoreIcon,
  TrendDownIcon,
} from "@/components/ui/Icons";
import { getCategories, getProductsCount } from "@/lib/catalogo.server";
import { getRetails } from "@/lib/comercios.server";
import { getOptionalUser } from "@/lib/user";

export const metadata: Metadata = {
  title: "Changuito · Compará precios de supermercados en Corrientes",
  description:
    "Armá tu lista de compras, compará precios entre supermercados de Corrientes y encontrá el comercio más cercano.",
};

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-[1160px] flex-col gap-8 px-6 pb-14 pt-8">
      {/* Hero */}
      <section className="appear relative overflow-hidden rounded-3xl bg-verde px-6 py-10 text-white sm:px-10 sm:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:radial-gradient(circle_at_1px_1px,#fff_1px,transparent_0)] [background-size:18px_18px]"
        />
        <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
          <div className="flex flex-col gap-4">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-mostaza">
              <SparklesIcon size={14} /> Corrientes · Comparador de precios
            </span>
            <h1 className="font-titulo text-4xl font-extrabold leading-[1.12] sm:text-[46px]">
              Armá tu lista. Compará. Ahorrá.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-crema/90 sm:text-lg">
              Descubrí en qué supermercado de Corrientes te sale más barata tu compra completa,
              revisá horarios y ubicá las sucursales cercanas antes de salir.
            </p>

            <Suspense fallback={<HeroActionsSkeleton />}>
              <HeroActions />
            </Suspense>
          </div>

          <div className="mx-auto flex flex-col items-center">
            <Changuito state="idle" className="h-auto w-44 sm:w-52" />
          </div>
        </div>
      </section>

      {/* Estadísticas en vivo desde el backend */}
      <Suspense fallback={<StatsSkeleton />}>
        <LiveStats />
      </Suspense>

      {/* Funcionalidades principales */}
      <section aria-labelledby="funciones-titulo" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-sm font-semibold text-naranja-texto dark:text-naranja-claro">Todo en un solo lugar</p>
          <h2 id="funciones-titulo" className="font-titulo text-2xl font-extrabold sm:text-[28px]">
            ¿Qué podés hacer con Changuito?
          </h2>
        </div>

        <ul className="grid gap-4 md:grid-cols-3">
          {[
            {
              title: "Listas de compras",
              description:
                "Armá una lista rápida sin registrarte o guardá tus listas en tu cuenta con presupuesto de referencia y categorías propias.",
              href: "/listas",
              cta: "Ir a mis listas",
              icon: <BasketIcon size={22} />,
            },
            {
              title: "Comparación de precios",
              description:
                "Calculamos el total de tu lista en cada comercio sin pedirte cuenta, cuánto ahorrás frente al más caro y qué productos faltan.",
              href: "/comparar",
              cta: "Armar lista y comparar",
              icon: <TrendDownIcon size={22} />,
            },
            {
              title: "Mapa de supermercados",
              description:
                "Explorá los comercios de Corrientes sin necesidad de iniciar sesión, filtrá por cadena y mirá cuáles están abiertos.",
              href: "/mapa",
              cta: "Abrir el mapa",
              icon: <MapPinIcon size={22} />,
            },
          ].map((card, i) => (
            <li key={card.title} className="list-card" style={{ "--i": i } as CSSProperties}>
              <article className="flex h-full flex-col gap-4 rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-6">
                <span className="list-card-icon grid size-12 place-items-center rounded-xl bg-crema dark:bg-elevado text-verde dark:text-menta">
                  {card.icon}
                </span>
                <div className="flex flex-col gap-1.5">
                  <h3 className="font-titulo text-lg font-extrabold">{card.title}</h3>
                  <p className="text-sm leading-relaxed text-texto-suave dark:text-noche-suave">{card.description}</p>
                </div>
                <Link
                  href={card.href}
                  className="mt-auto inline-flex w-fit items-center gap-1.5 text-sm font-bold text-verde dark:text-menta hover:text-verde-oscuro dark:hover:text-menta hover:underline"
                >
                  {card.cta} <ArrowRightIcon size={15} />
                </Link>
              </article>
            </li>
          ))}
        </ul>
      </section>

      {/* Cómo funciona */}
      <section
        aria-labelledby="pasos-titulo"
        className="appear rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-6 sm:p-8 [animation-delay:180ms]"
      >
        <h2 id="pasos-titulo" className="font-titulo text-xl font-extrabold">
          Cómo funciona en 3 pasos
        </h2>
        <ol className="mt-5 grid gap-5 sm:grid-cols-3">
          {[
            {
              step: "1",
              title: "Armá tu changuito",
              text: "Creá una lista con tus productos habituales y fijá cuánto esperás gastar.",
            },
            {
              step: "2",
              title: "Compará totales",
              text: "Consultamos los últimos precios publicados (SEPA y carga manual) en cada comercio.",
            },
            {
              step: "3",
              title: "Elegí dónde comprar",
              text: "Revisá el ahorro estimado, la ubicación en el mapa y los horarios de atención.",
            },
          ].map((item) => (
            <li key={item.step} className="flex items-start gap-3.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-mostaza font-titulo text-sm font-extrabold text-verde-oscuro">
                {item.step}
              </span>
              <div>
                <p className="font-titulo text-sm font-extrabold">{item.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-texto-suave dark:text-noche-suave">{item.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}

async function HeroActions() {
  const user = await getOptionalUser();

  if (user) {
    return (
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <Link
          href="/listas"
          className="btn-pop flex h-12 items-center gap-2 rounded-xl bg-mostaza px-5.5 text-sm font-bold text-verde-oscuro hover:bg-crema dark:hover:bg-elevado"
        >
          Ir a mis listas <ArrowRightIcon size={17} />
        </Link>
        <Link
          href="/mapa"
          className="flex h-12 items-center gap-2 rounded-xl border border-white/30 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
        >
          <MapPinIcon size={17} /> Explorar mapa
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-3">
      <Link
        href="/comparar"
        className="btn-pop flex h-12 items-center gap-2 rounded-xl bg-mostaza px-5.5 text-sm font-bold text-verde-oscuro hover:bg-crema dark:hover:bg-elevado"
      >
        <TrendDownIcon size={17} /> Armar lista y comparar
      </Link>
      <Link
        href="/mapa"
        className="flex h-12 items-center gap-2 rounded-xl border border-white/30 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
      >
        <MapPinIcon size={17} /> Explorar mapa
      </Link>
      <Link
        href="/register"
        className="px-2 text-sm font-semibold text-crema/90 underline-offset-4 hover:text-white hover:underline"
      >
        Crear cuenta gratis
      </Link>
    </div>
  );
}

function HeroActionsSkeleton() {
  return (
    <div className="mt-2 flex flex-wrap gap-3">
      <span className="h-12 w-52 animate-pulse rounded-xl bg-white/20" />
      <span className="h-12 w-44 animate-pulse rounded-xl bg-white/15" />
    </div>
  );
}

async function LiveStats() {
  let retailsCount = 0;
  let productsCount = 0;
  let categoriesCount = 0;

  try {
    const [retails, productsTotal, categories] = await Promise.all([
      getRetails(),
      getProductsCount(),
      getCategories(),
    ]);
    retailsCount = retails.length;
    productsCount = productsTotal;
    categoriesCount = categories.length;
  } catch {
    // Si el backend no responde todavía, no rompemos el Home
  }

  const stats = [
    { label: "Comercios activos", value: retailsCount, icon: <StoreIcon size={18} /> },
    { label: "Productos en catálogo", value: productsCount, icon: <BasketIcon size={18} /> },
    { label: "Categorías", value: categoriesCount, icon: <SparklesIcon size={18} /> },
  ];

  return (
    <section aria-label="Datos disponibles en Changuito" className="appear grid gap-3 sm:grid-cols-3 [animation-delay:80ms]">
      {stats.map((stat) => (
        <div key={stat.label} className="flex items-center gap-3.5 rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-5 py-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-crema dark:bg-elevado text-verde dark:text-menta">
            {stat.icon}
          </span>
          <div>
            <p className="font-titulo text-2xl font-extrabold leading-none tabular-nums text-verde dark:text-menta">
              {stat.value.toLocaleString("es-AR")}
            </p>
            <p className="mt-1 text-xs font-medium text-texto-suave dark:text-noche-suave">{stat.label}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

function StatsSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-3 sm:grid-cols-3">
      {Array.from({ length: 3 }, (_, i) => (
        <span key={i} className="h-20 animate-pulse rounded-2xl bg-white/70 dark:bg-superficie/70" />
      ))}
    </div>
  );
}
