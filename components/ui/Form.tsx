import type { ReactNode } from "react";

/** Etiqueta + campo + error o ayuda. Los ids siguen el patrón `${id}-error` / `${id}-ayuda`. */
export function Field({ id, label, error, hint, children }: {
  id: string; label: string; error?: string | null; hint?: string; children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-semibold">{label}</label>
      {children}
      {error
        ? <span id={`${id}-error`} className="text-xs font-medium text-naranja-texto dark:text-naranja-claro">{error}</span>
        : hint && <span id={`${id}-ayuda`} className="text-xs text-texto-suave dark:text-noche-suave">{hint}</span>}
    </div>
  );
}

export function ModalButtons({ onCancel, submitLabel, pending = false }: { onCancel: () => void; submitLabel: string; pending?: boolean }) {
  return (
    <div className="flex flex-wrap justify-end gap-2.5">
      <button type="button" onClick={onCancel}
        className="h-11.5 rounded-[10px] border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-4.5 text-sm font-semibold hover:bg-crema dark:hover:bg-elevado">Cancelar</button>
      <button type="submit" disabled={pending}
        className="h-11.5 rounded-[10px] bg-verde px-4.5 text-sm font-bold text-white hover:bg-verde-oscuro disabled:opacity-70">{submitLabel}</button>
    </div>
  );
}
