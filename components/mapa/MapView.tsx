"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useDeferredValue, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowRightIcon, ClockIcon, CloseIcon, LocateIcon, MapPinIcon, NavigationIcon, SearchIcon, StarIcon, StoreIcon } from "@/components/ui/Icons";
import { Stars } from "@/components/ui/Stars";
import { useGeolocation } from "@/hooks/useGeolocation";
import { useNow } from "@/hooks/useNow";
import {
  CORRIENTES_CENTER, directionsUrl, distanceKm, retailAddress, retailCoords, retailStatus, scheduleRows, type Retail,
} from "@/lib/comercios";
import { formatDistance } from "@/lib/format";

// Leaflet usa `window`: el mapa se carga solo en el navegador
const RetailMap = dynamic(() => import("@/components/mapa/RetailMap"), {
  ssr: false,
  loading: () => <div className="grid size-full place-items-center bg-crema/60 dark:bg-elevado/60 text-sm text-texto-suave dark:text-noche-suave">Cargando mapa…</div>,
});

export function MapView({ retails }: { retails: Retail[] }) {
  const geo = useGeolocation();
  const now = useNow();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [chain, setChain] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const q = useDeferredValue(search).trim().toLowerCase();

  const keyOf = (r: Retail) => r.markerKey ?? r.id;

  const chains = useMemo(() => {
    const unique = new Set<string>();
    for (const r of retails) {
      if (r.chain?.trim()) unique.add(r.chain.trim());
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b, "es"));
  }, [retails]);

  const origin = geo.coords ?? CORRIENTES_CENTER;
  const distances = useMemo(
    () => Object.fromEntries(retails.map((r) => [keyOf(r), distanceKm(origin, retailCoords(r))])),
    [retails, origin],
  );

  const visible = retails
    .filter((r) => !chain || r.chain === chain)
    .filter((r) => !onlyOpen || (now && retailStatus(r, now).open))
    .filter((r) => !q || `${r.name} ${r.chain ?? ""} ${r.zone} ${retailAddress(r)}`.toLowerCase().includes(q))
    .sort((a, b) => distances[keyOf(a)] - distances[keyOf(b)]);

  const mapSectionRef = useRef<HTMLElement>(null);

  // En mobile el mapa queda arriba de la lista: al elegir un comercio lo llevamos a la vista
  function selectFromList(key: string) {
    setSelectedKey(key);
    if (window.matchMedia("(max-width: 1023px)").matches) {
      mapSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  const selected = visible.find((r) => keyOf(r) === selectedKey) ?? retails.find((r) => keyOf(r) === selectedKey) ?? null;
  const granted = geo.status === "granted";

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[380px_minmax(0,1fr)]">
      <section aria-labelledby="cercanos-titulo"
        className="appear order-2 flex min-w-0 flex-col rounded-2xl border border-borde dark:border-noche-borde bg-white/80 dark:bg-superficie/80 p-3 sm:p-4 lg:order-1 lg:h-[calc(100dvh-14rem)] lg:min-h-[520px]">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 id="cercanos-titulo" className="font-titulo text-base font-extrabold">Supermercados cercanos</h2>
            <p className="text-xs text-texto-suave dark:text-noche-suave">{granted ? "Ordenados por distancia a tu ubicación" : "Distancias desde el centro de Corrientes"}</p>
          </div>
          <span className="rounded-full bg-crema dark:bg-elevado px-2.5 py-0.5 text-xs font-bold" aria-label={`${visible.length} comercios`}>{visible.length}</span>
        </div>

        <div className="relative mt-3">
          <label htmlFor="buscar-comercio" className="sr-only">Buscar comercio o zona</label>
          <SearchIcon size={18} className="absolute left-3.5 top-[15px] text-texto-suave dark:text-noche-suave" />
          <input id="buscar-comercio" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar comercio o zona…"
            className="h-12 w-full rounded-xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie pl-10.5 pr-3.5 outline-verde dark:outline-menta focus:outline-2" />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <button type="button" aria-pressed={onlyOpen} onClick={() => setOnlyOpen((v) => !v)}
            className={`flex h-10 min-w-0 items-center justify-center gap-2 rounded-xl border px-2.5 text-[13px] font-semibold transition-colors sm:justify-start sm:px-3 ${
              onlyOpen ? "border-verde dark:border-menta bg-verde text-white" : "border-borde dark:border-noche-borde bg-white dark:bg-superficie text-texto-suave dark:text-noche-suave hover:border-verde dark:hover:border-menta hover:text-verde dark:hover:text-menta"}`}>
            <span className={`size-2 shrink-0 rounded-full ${onlyOpen ? "bg-mostaza" : "bg-verde"}`} /> <span className="truncate">Solo abiertos</span>
          </button>
          <button type="button" onClick={geo.request} disabled={geo.status === "requesting"}
            className={`flex h-10 min-w-0 items-center justify-center gap-2 rounded-xl border px-2.5 text-[13px] font-semibold transition-colors disabled:cursor-wait sm:justify-start sm:px-3 disabled:opacity-70 ${
              granted ? "border-verde/30 dark:border-menta/30 bg-verde/10 dark:bg-menta/10 text-verde dark:text-menta" : "border-borde dark:border-noche-borde bg-white dark:bg-superficie text-texto-suave dark:text-noche-suave hover:border-verde dark:hover:border-menta hover:text-verde dark:hover:text-menta"}`}>
            <LocateIcon size={16} className="shrink-0" />
            <span className="truncate">
              {geo.status === "requesting" ? "Buscando…" : (
                <>
                  <span className="sm:hidden">{granted ? "Actualizar" : "Mi ubicación"}</span>
                  <span className="hidden sm:inline">{granted ? "Actualizar ubicación" : "Usar mi ubicación"}</span>
                </>
              )}
            </span>
          </button>
        </div>
        {geo.message && <p role="status" className="mt-2 rounded-lg bg-mostaza/15 px-3 py-2 text-xs">{geo.message}</p>}

        {chains.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por cadena">
            <button type="button" aria-pressed={!chain} onClick={() => setChain(null)}
              className={`h-8 rounded-full border px-2.5 text-xs font-semibold transition-colors ${
                !chain ? "border-verde dark:border-menta bg-verde text-white" : "border-borde dark:border-noche-borde bg-white dark:bg-superficie text-texto-suave dark:text-noche-suave hover:border-verde dark:hover:border-menta hover:text-verde dark:hover:text-menta"}`}>
              Todas las cadenas
            </button>
            {chains.map((c) => (
              <button key={c} type="button" aria-pressed={chain === c} onClick={() => setChain(chain === c ? null : c)}
                className={`h-8 rounded-full border px-2.5 text-xs font-semibold transition-colors ${
                  chain === c ? "border-verde dark:border-menta bg-verde text-white" : "border-borde dark:border-noche-borde bg-white dark:bg-superficie text-texto-suave dark:text-noche-suave hover:border-verde dark:hover:border-menta hover:text-verde dark:hover:text-menta"}`}>
                {c}
              </button>
            ))}
          </div>
        )}

        <ul className="mt-3 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
          {visible.length === 0 ? (
            <li className="rounded-xl border border-dashed border-borde dark:border-noche-borde px-3 py-8 text-center text-sm text-texto-suave dark:text-noche-suave">
              No hay comercios que coincidan con el filtro.
            </li>
          ) : visible.map((r, i) => {
            const rKey = keyOf(r);
            const status = now ? retailStatus(r, now) : null;
            const active = rKey === selectedKey;
            return (
              <li key={rKey} className="list-card" style={{ "--i": i } as CSSProperties}>
                <button type="button" aria-pressed={active} onClick={() => selectFromList(rKey)}
                  className={`w-full rounded-xl border p-3 text-left transition-colors ${
                    active ? "border-verde/50 dark:border-menta/50 bg-verde/5 dark:bg-menta/5" : "border-borde dark:border-noche-borde bg-white dark:bg-superficie hover:border-verde/40"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{r.name}</p>
                      {r.chain && <span className="mt-0.5 inline-block rounded bg-crema dark:bg-elevado px-1.5 py-0.5 text-[10px] font-semibold text-texto-suave dark:text-noche-suave">{r.chain}</span>}
                    </div>
                    <span className="shrink-0 rounded-full bg-mostaza/40 px-2 py-0.5 text-[11px] font-bold tabular-nums text-verde-oscuro dark:text-menta">
                      {formatDistance(distances[rKey])}
                    </span>
                  </div>
                  <p className="mt-1 flex min-w-0 items-center gap-1 text-xs text-texto-suave dark:text-noche-suave">
                    <MapPinIcon size={13} className="shrink-0" />
                    <span className="truncate">{retailAddress(r)}{r.zone ? ` · ${r.zone}` : ""}</span>
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px]">
                    {status && (
                      <span className={`flex items-center gap-1 font-semibold ${status.open ? "text-verde dark:text-menta" : "text-naranja-texto dark:text-naranja-claro"}`}>
                        <span className={`size-1.5 rounded-full ${status.open ? "bg-verde" : "bg-naranja"}`} /> {status.label}
                      </span>
                    )}
                    <span className="flex items-center gap-1 text-texto-suave dark:text-noche-suave">
                      <StarIcon size={12} filled /> {r.reviewsCount ? r.averageScore.toFixed(1).replace(".", ",") : "Sin opiniones"}
                    </span>
                    <span className="flex items-center gap-1 text-texto-suave dark:text-noche-suave"><ClockIcon size={12} /> {scheduleRows(r)[0]?.hours}</span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section ref={mapSectionRef} aria-label="Mapa"
        className="appear relative order-1 h-80 min-w-0 scroll-mt-4 overflow-hidden rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie sm:h-96 lg:order-2 lg:h-[calc(100dvh-14rem)] lg:min-h-[520px] [animation-delay:60ms]">
        <RetailMap retails={visible} distances={distances} selectedId={selectedKey} onSelect={setSelectedKey} user={geo.coords} />

        {selected && (
          <div className="appear absolute inset-x-2 bottom-2 z-[500] rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-3 shadow-xl sm:bottom-3 sm:p-4 sm:inset-x-auto sm:left-4 sm:w-80">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-titulo text-[15px] font-extrabold">{selected.name}</p>
                <p className="flex min-w-0 items-center gap-1 text-xs text-texto-suave dark:text-noche-suave">
                  <MapPinIcon size={13} className="shrink-0" />
                  <span className="truncate">{retailAddress(selected)}{selected.zone ? ` · ${selected.zone}` : ""}</span>
                </p>
              </div>
              <button type="button" aria-label="Cerrar tarjeta" onClick={() => setSelectedKey(null)}
                className="grid size-9 place-items-center rounded-full text-texto-suave dark:text-noche-suave hover:bg-crema dark:hover:bg-elevado"><CloseIcon size={16} /></button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
              <span className="rounded-full bg-mostaza/40 px-2 py-0.5 font-bold tabular-nums">{formatDistance(distances[keyOf(selected)])}</span>
              {selected.chain && <span className="rounded-full bg-crema dark:bg-elevado px-2 py-0.5 font-semibold text-texto-suave dark:text-noche-suave">{selected.chain}</span>}
              {now && (
                <span className={`font-semibold ${retailStatus(selected, now).open ? "text-verde dark:text-menta" : "text-naranja-texto dark:text-naranja-claro"}`}>
                  {retailStatus(selected, now).label}
                </span>
              )}
              {selected.reviewsCount > 0 && <Stars value={selected.averageScore} />}
            </div>
            <div className="mt-3 flex gap-2">
              <Link href={`/comercios/${selected.id}`}
                className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-verde px-3 text-[13px] font-semibold text-white hover:bg-verde-oscuro">
                <StoreIcon size={15} /> Ver comercio <ArrowRightIcon size={15} />
              </Link>
              <a href={directionsUrl(selected)} target="_blank" rel="noreferrer"
                className="flex h-10 items-center gap-1.5 rounded-lg border border-borde dark:border-noche-borde px-3 text-[13px] font-semibold hover:bg-crema dark:hover:bg-elevado">
                <NavigationIcon size={15} /> Ir
              </a>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
