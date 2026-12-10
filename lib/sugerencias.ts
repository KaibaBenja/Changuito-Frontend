// Sugerencias de precio (entidad Report del backend).

/** Igual que el enum StatusReport del backend (llega como número). */
export const SUGGESTION_STATUS = { pending: 0, approved: 1, rejected: 2 } as const;

export type SuggestionStatus = (typeof SUGGESTION_STATUS)[keyof typeof SUGGESTION_STATUS];

export type Suggestion = {
  id: string;
  priceId: string;
  userId: string;
  userName: string;
  newValue: number;
  description: string | null;
  status: SuggestionStatus;
  createdAt: string;
};
