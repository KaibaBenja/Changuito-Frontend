import { Suspense } from "react";
import type { Metadata } from "next";
import { MapView } from "@/components/mapa/MapView";
import { getRetailsForMap } from "@/lib/comercios.server";

export const metadata: Metadata = { title: "Mapa de comercios · Changuito" };

export default function MapaPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1160px] flex-col gap-4 px-4 pb-8 pt-6 sm:gap-5 sm:px-6 sm:pb-12 sm:pt-8">
      <div className="appear flex flex-col gap-1">
        <p className="text-sm font-semibold text-naranja-texto dark:text-naranja-claro">Comercios en Corrientes</p>
        <h1 className="font-titulo text-[26px] font-extrabold leading-tight sm:text-[32px]">Mapa de supermercados</h1>
        <p className="max-w-xl text-texto-suave dark:text-noche-suave">Encontrá el comercio más cercano y revisá los horarios antes de salir.</p>
      </div>
      <Suspense fallback={<span aria-busy="true" aria-label="Cargando el mapa" className="h-80 animate-pulse sm:h-96 lg:h-[70vh] rounded-2xl bg-white/70 dark:bg-superficie/70" />}>
        <Map />
      </Suspense>
    </main>
  );
}

async function Map() {
  const retails = await getRetailsForMap();
  return <MapView retails={retails} />;
}
