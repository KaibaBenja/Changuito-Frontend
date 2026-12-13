import { Suspense } from "react";
import type { Metadata } from "next";
import { ListsView } from "@/components/listas/ListsView";
import { getMyLists } from "@/lib/listas";

export const metadata: Metadata = { title: "Mis listas · Changuito" };

export default function ListasPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1160px] flex-col gap-6 px-6 pb-12 pt-8">
      <Suspense fallback={<ListsSkeleton />}>
        <Lists />
      </Suspense>
    </main>
  );
}

async function Lists() {
  const lists = await getMyLists();
  return <ListsView initialLists={lists} />;
}

function ListsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando tus listas" className="flex animate-pulse flex-col gap-6">
      <div className="flex flex-col gap-2">
        <span className="h-5 w-28 rounded bg-white/70 dark:bg-superficie/70" />
        <span className="h-9 w-80 rounded bg-white/70 dark:bg-superficie/70" />
      </div>
      <span className="h-12 w-full max-w-[480px] rounded-xl bg-white/70 dark:bg-superficie/70" />
      <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
        {Array.from({ length: 4 }, (_, i) => <span key={i} className="h-[220px] rounded-2xl bg-white/70 dark:bg-superficie/70" />)}
      </div>
    </div>
  );
}
