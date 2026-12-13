"use client";

import { GlobeIcon, MapPinIcon, NavigationIcon } from "@/components/ui/Icons";
import { Stars } from "@/components/ui/Stars";
import { useNow } from "@/hooks/useNow";
import { directionsUrl, retailAddress, retailStatus, type Retail } from "@/lib/comercios";

export function RetailHeader({ retail }: { retail: Retail }) {
  const now = useNow();
  const status = now ? retailStatus(retail, now) : null;

  return (
    <section className="appear relative overflow-hidden rounded-2xl bg-verde p-6 text-white sm:p-7">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:radial-gradient(circle_at_1px_1px,#fff_1px,transparent_0)] [background-size:18px_18px]" />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {retail.chain && (
              <span className="rounded-full bg-mostaza px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-verde-oscuro">{retail.chain}</span>
            )}
            {retail.zone && (
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-mostaza">{retail.zone}</span>
            )}
            {status && (
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${status.open ? "bg-white dark:bg-superficie text-verde dark:text-menta" : "bg-naranja text-texto dark:text-noche-texto"}`}>
                {status.label}
              </span>
            )}
          </div>
          <h1 className="mt-3 font-titulo text-[32px] font-extrabold leading-tight">{retail.name}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-white/85">
            <MapPinIcon size={16} className="text-mostaza" /> {retailAddress(retail)}, {retail.zone}
          </p>
          <div className="mt-3 flex items-center gap-2 text-sm">
            {retail.reviewsCount > 0 ? (
              <>
                <Stars value={retail.averageScore} size={16} />
                <span className="font-semibold tabular-nums">{retail.averageScore.toFixed(1).replace(".", ",")}</span>
                <span className="text-xs text-white/70">({retail.reviewsCount} {retail.reviewsCount === 1 ? "opinión" : "opiniones"})</span>
              </>
            ) : (
              <span className="text-xs text-white/75">Todavía sin opiniones</span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <a href={directionsUrl(retail)} target="_blank" rel="noreferrer"
            className="btn-pop flex h-11 items-center gap-1.5 rounded-xl bg-mostaza px-4 text-sm font-bold text-verde-oscuro hover:bg-white dark:hover:bg-elevado">
            <NavigationIcon size={16} /> Cómo llegar
          </a>
          {retail.url && /^https?:\/\//.test(retail.url) ? (
            <a href={retail.url} target="_blank" rel="noreferrer"
              className="flex h-11 items-center gap-1.5 rounded-xl border border-white/30 px-4 text-sm font-semibold hover:bg-white/10">
              <GlobeIcon size={16} /> Sitio web
            </a>
          ) : (
            <span className="text-xs text-white/75 flex items-center gap-1.5">
              <GlobeIcon size={16} className="text-mostaza opacity-50" /> Sin URL
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
