import { SUGGESTION_STATUS, type SuggestionStatus } from "@/lib/sugerencias";

export const SUGGESTION_BADGE: Record<SuggestionStatus, { label: string; filter: string; className: string }> = {
  [SUGGESTION_STATUS.pending]: { label: "Pendiente", filter: "Pendientes", className: "bg-mostaza text-[#3A2A08]" },
  [SUGGESTION_STATUS.approved]: { label: "Aprobada", filter: "Aprobadas", className: "bg-verde text-white" },
  [SUGGESTION_STATUS.rejected]: { label: "Rechazada", filter: "Rechazadas", className: "bg-naranja/15 text-naranja-texto dark:text-naranja-claro" },
};

export function SuggestionBadge({ status }: { status: SuggestionStatus }) {
  return (
    <span className={`rounded-md px-2 py-1 text-xs font-bold ${SUGGESTION_BADGE[status].className}`}>
      {SUGGESTION_BADGE[status].label}
    </span>
  );
}
