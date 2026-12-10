"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useDeferredValue, useMemo, useState, type CSSProperties } from "react";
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
  loading: () => <div className="grid size-full place-items-center bg-crema/60 dark:bg-elevado text-sm text-texto-suave dark:text-noche-suave">Cargando mapa…</div>,
});

export function MapView({ retails }: { retails: Retail[] }) {
  const geo = useGeolocation();
  const now = useNow();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [search, setSearch] = useState("");
  const q = useDeferredValue(search).trim().toLowerCase();

  const origin = geo.coords ?? CORRIENTES_CENTER;
  const distances = useMemo(
    () => Object.fromEntries(retails.map((r) => [r.id, distanceKm(origin, retailCoords(r))])),
    [retails, origin],
  );

  const visible = retails
    .filter((r) => !onlyOpen || (now && retailStatus(r, now).open))
    .filter((r) => !q || `${r.name} ${r.zone} ${retailAddress(r)}`.toLowerCase().includes(q))
    .sort((a, b) => distances[a.id] - distances[b.id]);

  const selected = retails.find((r) => r.id === selectedId) ?? null;
  const granted = geo.status === "granted";

  return (
    <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
      <section aria-labelledby="cercanos-titulo"
        className="appear order-2 flex flex-col rounded-2xl border border-borde dark:border-noche-borde bg-white/80 dark:bg-superficie p-4 lg:order-1 lg:h-[calc(100dvh-14rem)] lg:min-h-[520px]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 id="cercanos-titulo" className="font-titulo text-base font-extrabold">Supermercados cercanos</h2>
            <p className="text-xs text-texto-suave dark:text-noche-suave">{granted ? "Ordenados por distancia a tu ubicación" : "Distancias desde el centro de Corrientes"}</p>
          </div>
          <span className="rounded-full bg-crema dark:bg-elevado px-2.5 py-0.5 text-xs font-bold" aria-label={`${visible.length} comercios`}>{visible.length}</span>
        </div>

        <div className="relative mt-3">
          <label htmlFor="buscar-comercio" className="sr-only">Buscar comercio o zona</label>
          <SearchIcon size={18} className="absolute left-3.5 top-[15px] text-texto-suave dark:text-noche-suave" />
          <input id="buscar-comercio" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar comercio o zona…"
            className="h-12 w-full rounded-xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie pl-10.5 pr-3.5 outline-verde focus:outline-2" />
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" aria-pressed={onlyOpen} onClick={() => setOnlyOpen((v) => !v)}
            className={`flex h-10 items-center gap-2 rounded-xl border px-3 text-[13px] font-semibold transition-colors ${
              onlyOpen ? "border-verde bg-verde text-white" : "border-borde dark:border-noche-borde bg-white dark:bg-superficie text-texto-suave dark:text-noche-suave hover:border-verde dark:hover:border-menta hover:text-verde dark:hover:text-menta"}`}>
            <span className={`size-2 rounded-full ${onlyOpen ? "bg-mostaza" : "bg-verde"}`} /> Solo abiertos ahora
          </button>
          <button type="button" onClick={geo.request} disabled={geo.status === "requesting"}
            className={`flex h-10 items-center gap-2 rounded-xl border px-3 text-[13px] font-semibold transition-colors disabled:cursor-wait disabled:opacity-70 ${
              granted ? "border-verde/30 bg-verde/10 text-verde dark:text-menta" : "border-borde dark:border-noche-borde bg-white dark:bg-superficie text-texto-suave dark:text-noche-suave hover:border-verde dark:hover:border-menta hover:text-verde dark:hover:text-menta"}`}>
            <LocateIcon size={16} />
            {geo.status === "requesting" ? "Buscando…" : granted ? "Actualizar ubicación" : "Usar mi ubicación"}
          </button>
        </div>
        {geo.message && <p role="status" className="mt-2 rounded-lg bg-mostaza/15 px-3 py-2 text-xs">{geo.message}</p>}

        <ul className="mt-3 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
          {visible.length === 0 ? (
            <li className="rounded-xl border border-dashed border-borde dark:border-noche-borde px-3 py-8 text-center text-sm text-texto-suave dark:text-noche-suave">
              No hay comercios que coincidan con el filtro.
            </li>
          ) : visible.map((r, i) => {
            const status = now ? retailStatus(r, now) : null;
            const active = r.id === selectedId;
            return (
              <li key={r.id} className="list-card" style={{ "--i": i } as CSSProperties}>
                <button type="button" aria-pressed={active} onClick={() => setSelectedId(r.id)}
                  className={`w-full rounded-xl border p-3 text-left transition-colors ${
                    active ? "border-verde/50 bg-verde/5" : "border-borde dark:border-noche-borde bg-white dark:bg-superficie hover:border-verde/40"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-bold">{r.name}</p>
                    <span className="shrink-0 rounded-full bg-mostaza/40 px-2 py-0.5 text-[11px] font-bold tabular-nums text-verde-oscuro dark:text-menta">
                      {formatDistance(distances[r.id])}
                    </span>
                  </div>
                  <p className="mt-1 flex items-center gap-1 truncate text-xs text-texto-suave dark:text-noche-suave">
                    <MapPinIcon size={13} className="shrink-0" /> {retailAddress(r)} · {r.zone}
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

      <section aria-label="Mapa"
        className="appear relative order-1 h-80 overflow-hidden rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie sm:h-96 lg:order-2 lg:h-[calc(100dvh-14rem)] lg:min-h-[520px] [animation-delay:60ms]">
        <RetailMap retails={retails} distances={distances} selectedId={selectedId} onSelect={setSelectedId} user={geo.coords} />

        {selected && (
          <div className="appear absolute inset-x-3 bottom-3 z-[500] rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-4 shadow-xl sm:inset-x-auto sm:left-4 sm:w-80">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-titulo text-[15px] font-extrabold">{selected.name}</p>
                <p className="flex items-center gap-1 truncate text-xs text-texto-suave dark:text-noche-suave"><MapPinIcon size={13} /> {retailAddress(selected)} · {selected.zone}</p>
              </div>
              <button type="button" aria-label="Cerrar tarjeta" onClick={() => setSelectedId(null)}
                className="grid size-9 place-items-center rounded-full text-texto-suave dark:text-noche-suave hover:bg-crema dark:hover:bg-elevado"><CloseIcon size={16} /></button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
              <span className="rounded-full bg-mostaza/40 px-2 py-0.5 font-bold tabular-nums">{formatDistance(distances[selected.id])}</span>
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
