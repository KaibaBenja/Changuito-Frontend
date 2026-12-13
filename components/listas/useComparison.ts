"use client";

import { useRef, useMemo, useEffect } from "react";
import { bestPrices } from "@/lib/catalogo";
import { fromBackendComparison, filterComparisonsByRadius } from "@/lib/comparacion";
import { type BackendComparisonResult } from "@/lib/comparacion";
import { type Product } from "@/lib/catalogo";
import { type Retail } from "@/lib/comercios";
import { CORRIENTES_CENTER } from "@/lib/comercios";

export function useComparison(
  comparison: BackendComparisonResult | null,
  retails: Retail[],
  knownProducts: Product[],
  DEFAULT_RADIUS_KM = 10,
) {
  const comparisonRequestId = useRef(0);

  useEffect(() => {
    return () => {
      // Limpieza en ListDetailView
    };
  }, []);

  const derived = useMemo(
    () => fromBackendComparison(comparison, retails, knownProducts),
    [comparison, retails, knownProducts],
  );
  const { comparisons: nearbyComparisons } = useMemo(
    () => filterComparisonsByRadius(derived.comparisons, CORRIENTES_CENTER, DEFAULT_RADIUS_KM),
    [derived.comparisons],
  );
  const nearbyRetailIds = useMemo(
    () => new Set(nearbyComparisons.map((c) => c.retail.id)),
    [nearbyComparisons],
  );
  const best = useMemo(
    () => bestPrices(derived.prices.filter((p) => nearbyRetailIds.has(p.retailId))),
    [derived.prices, nearbyRetailIds],
  );

  const estimate = useMemo(() => {
    const comparable = nearbyComparisons.filter((c) => c.comparable);
    const cheapest = nearbyComparisons.find((c) => c.cheapest) ?? comparable[0] ?? null;
    const maxTotal = comparable.length ? Math.max(...comparable.map((c) => c.total)) : 0;
    return { cheapest, savings: cheapest ? Math.max(0, maxTotal - cheapest.total) : 0, retailsCount: comparable.length };
  }, [nearbyComparisons]);

  return {
    derived,
    nearbyComparisons,
    best,
    estimate,
  };
}