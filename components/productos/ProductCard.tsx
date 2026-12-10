import Link from "next/link";
import type { CSSProperties } from "react";
import { ProductThumb } from "@/components/ui/ProductThumb";
import type { Product } from "@/lib/catalogo";
import { formatPrice, plural } from "@/lib/format";

export function ProductCard({ product, categoryName, bestPrice, retailCount, index }: {
  product: Product;
  categoryName: string;
  bestPrice?: number;
  retailCount: number;
  index: number;
}) {
  return (
    // El escalonado se corta en 8 para que las últimas tarjetas no tarden en aparecer
    <li className="list-card" style={{ "--i": Math.min(index, 8) } as CSSProperties}>
      <article className="relative flex h-full flex-col gap-3 rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-5">
        <div className="flex items-start gap-3">
          <ProductThumb product={product} />
          <div className="min-w-0">
            <h2 className="font-titulo text-[17px] font-extrabold leading-tight">
              {/* El enlace cubre toda la tarjeta */}
              <Link href={`/productos/${product.id}`} className="after:absolute after:inset-0 after:rounded-2xl">
                {product.name}
              </Link>
            </h2>
            <p className="mt-0.5 text-[13px] text-texto-suave dark:text-noche-suave">{product.brand} · {product.unitOfMeasurement}</p>
          </div>
        </div>
        <span className="w-fit rounded-md bg-crema dark:bg-elevado px-2 py-0.5 text-[11.5px] font-semibold text-texto-suave dark:text-noche-suave">{categoryName}</span>
        <div className="mt-auto flex items-end justify-between gap-2 border-t border-borde dark:border-noche-borde pt-3">
          {bestPrice === undefined ? (
            <p className="text-sm font-semibold text-naranja-texto dark:text-naranja-claro">Sin precio</p>
          ) : (
            <p className="text-xs text-texto-suave dark:text-noche-suave">
              desde <span className="block font-titulo text-xl font-extrabold tabular-nums text-verde dark:text-menta">{formatPrice(bestPrice)}</span>
            </p>
          )}
          <p className="text-xs text-texto-suave dark:text-noche-suave">{plural(retailCount, "comercio", "comercios")}</p>
        </div>
      </article>
    </li>
  );
}
