// Sugerencias de precio (entidad Report del backend).
// Por ahora son datos de ejemplo guardados en el navegador (ver hooks/useSuggestions.ts):
// al conectar, la lista sale de GET /reports (el backend devuelve solo las propias)
// y el alta pasa a ser POST /reports con { priceId, newValue, description }.

/** Igual que el enum StatusReport del backend (llega como número). */
export const SUGGESTION_STATUS = { pending: 0, approved: 1, rejected: 2 } as const;

export type SuggestionStatus = (typeof SUGGESTION_STATUS)[keyof typeof SUGGESTION_STATUS];

export type Suggestion = {
  id: string;
  priceId: string;
  newValue: number;
  description: string | null;
  status: SuggestionStatus;
  createdAt: string;
};

const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

export const SAMPLE_SUGGESTIONS: Suggestion[] = [
  { id: "s1", priceId: "p1-r1", newValue: 3600, description: "Cambió el precio en la góndola.", status: SUGGESTION_STATUS.pending, createdAt: daysAgo(1) },
  { id: "s2", priceId: "p9-r1", newValue: 1320, description: null, status: SUGGESTION_STATUS.approved, createdAt: daysAgo(4) },
  { id: "s3", priceId: "p13-r4", newValue: 2500, description: "Había una promo 2x1.", status: SUGGESTION_STATUS.rejected, createdAt: daysAgo(9) },
];
