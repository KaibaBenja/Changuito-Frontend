"use client";

import Link from "next/link";
import { useState } from "react";
import { ReportPriceModal, type ReportTarget } from "@/components/comparar/ReportPriceModal";
import { MapPinIcon } from "@/components/ui/Icons";
import { Toast, useToast } from "@/components/ui/Toast";
import type { Price, Product } from "@/lib/catalogo";
import { retailAddress, type Retail } from "@/lib/comercios";
import { formatDate, formatPrice } from "@/lib/format";

/** Precios de un producto por comercio (del más barato al más caro), con el botón para sugerir otro. */
export function OfferList({ product, offers, missing }: {
  product: Product;
  offers: { price: Price; retail: Retail }[];
  missing: Retail[];
}) {
  const [target, setTarget] = useState<ReportTarget | null>(null);
  const [toast, showToast] = useToast();
  const cheapest = offers[0]?.price.value;

  return (
    <>
      <ul className="mt-3 flex flex-col divide-y divide-borde dark:divide-noche-borde">
        {offers.map(({ price, retail }) => (
          <li key={price.id} className="flex items-start justify-between gap-3 py-3.5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/comercios/${retail.id}`} className="font-bold hover:text-verde dark:hover:text-menta hover:underline">{retail.name}</Link>
                {price.value === cheapest && <span className="rounded-md bg-verde px-2 py-0.5 text-[11px] font-bold text-white">Más barato</span>}
              </div>
              <p className="mt-0.5 flex items-center gap-1 text-[13px] text-texto-suave dark:text-noche-suave">
                <MapPinIcon size={14} className="shrink-0" /> {retailAddress(retail)} · {retail.zone}
              </p>
              <p className="mt-1 text-xs text-texto-suave dark:text-noche-suave">
                {price.source} · <span suppressHydrationWarning>actualizado {formatDate(price.lastModifiedAt)}</span>
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end">
              <p className="font-titulo text-xl font-extrabold tabular-nums">{formatPrice(price.value)}</p>
              {cheapest !== undefined && price.value > cheapest && <p className="text-xs text-naranja-texto dark:text-naranja-claro">+{formatPrice(price.value - cheapest)}</p>}
              <button type="button" onClick={() => setTarget({ product, retail, price })}
                aria-label={`Sugerir precio en ${retail.name}`}
                className="mt-2 h-9 rounded-[10px] border border-borde dark:border-noche-borde px-3 text-xs font-semibold text-verde dark:text-menta hover:bg-crema dark:hover:bg-elevado">
                Sugerir precio
              </button>
            </div>
          </li>
        ))}
        {missing.map((retail) => (
          <li key={retail.id} className="flex items-center justify-between gap-3 py-3.5 text-sm">
            <Link href={`/comercios/${retail.id}`} className="font-semibold text-texto-suave dark:text-noche-suave hover:text-verde dark:hover:text-menta hover:underline">{retail.name}</Link>
            <span className="text-naranja-texto dark:text-naranja-claro">Sin precio</span>
          </li>
        ))}
      </ul>

      <ReportPriceModal target={target} onClose={() => setTarget(null)}
        onSent={() => { setTarget(null); showToast("¡Gracias! La encontrás en Mis sugerencias"); }} />
      <Toast message={toast} />
    </>
  );
}
