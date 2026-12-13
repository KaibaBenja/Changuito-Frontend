"use client";

import Link from "next/link";
import { PriceMatrix } from "@/components/comparar/PriceMatrix";
import { RetailCard } from "@/components/comparar/RetailCard";
import type { ReportTarget } from "@/components/comparar/ReportPriceModal";
import { useUser } from "@/components/providers/UserProvider";
import { MapPinIcon } from "@/components/ui/Icons";
import type { Product } from "@/lib/catalogo";
import type { fromBackendComparison } from "@/lib/comparacion";
import type { ShoppingListItem } from "@/lib/listas";

type CompareMode = "comercio" | "producto";

export function ComparisonResults({
  mode,
  comparisons,
  items,
  prices,
  products,
  expanded,
  onToggle,
  onRequestReport,
}: {
  mode: CompareMode;
  comparisons: ReturnType<typeof fromBackendComparison>["comparisons"];
  items: ShoppingListItem[];
  prices: ReturnType<typeof fromBackendComparison>["prices"];
  products: Product[];
  expanded: string | null;
  onToggle: (retailId: string) => void;
  onRequestReport: (target: ReportTarget, isLoggedIn: boolean) => void;
}) {
  const user = useUser();
  const handleReport = (target: ReportTarget) => onRequestReport(target, Boolean(user));

  if (mode === "comercio") {
    return (
      <div key="comercio" role="tabpanel" aria-label="Por comercio" className="appear flex flex-col gap-3">
        {comparisons.map((c, i) => (
          <RetailCard
            key={c.retail.id}
            comparison={c}
            rank={i + 1}
            items={items}
            prices={prices}
            products={products}
            expanded={expanded === c.retail.id}
            onToggle={() => onToggle(c.retail.id)}
            onReport={handleReport}
          />
        ))}
      </div>
    );
  }

  return (
    <div key="producto" role="tabpanel" aria-label="Producto por producto" className="appear flex flex-col gap-4">
      <PriceMatrix
        items={items}
        retails={comparisons.map((c) => c.retail)}
        prices={prices}
        products={products}
        onReport={handleReport}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-4 py-3">
        <p className="text-sm text-texto-suave dark:text-noche-suave">El total de cada comercio suma solo los productos que tienen precio.</p>
        <Link href="/mapa" className="flex h-10 items-center gap-1.5 text-sm font-semibold text-verde dark:text-menta hover:underline">
          <MapPinIcon size={16} /> Ver comercios en el mapa
        </Link>
      </div>
    </div>
  );
}