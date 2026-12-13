"use client";

import { useId, useState, useTransition } from "react";
import { Modal } from "@/components/ui/Modal";
import type { ActionResult } from "@/lib/admin";
import { useAdminToast } from "./AdminToast";
import { btnRowDanger, btnRowOk, btnSecondary } from "./ui";

/** Botón con confirmación (por defecto "Eliminar"; el borrado en el backend es lógico y no pierde historial). */
export function ConfirmButton({ label = "Eliminar", title, description, confirmLabel = "Sí, eliminar", pendingLabel = "Eliminando…", variant = "danger", disabled = false, action }: {
  label?: string;
  title: string;
  description: string;
  confirmLabel?: string;
  /** Texto del botón de confirmación mientras la acción está en curso. */
  pendingLabel?: string;
  /** "danger" para bajar de estado (borrar, quitar rol), "ok" para promocionar. */
  variant?: "danger" | "ok";
  /** Botón deshabilitado (p. ej. la fila del propio usuario): no abre el modal. */
  disabled?: boolean;
  /** Server Action ya enlazada al id (action.bind(null, id)). */
  action: () => Promise<ActionResult>;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const toast = useAdminToast();
  const titleId = useId();

  function confirm() {
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        setOpen(false);
        if (result.message) toast(result.message);
      } else {
        setError(result.error);
        toast(result.error);
      }
    });
  }

  return (
    <>
      <button type="button" className={variant === "ok" ? btnRowOk : btnRowDanger} disabled={disabled} onClick={() => { setError(null); setOpen(true); }}>{label}</button>
      <Modal open={open} onClose={() => !pending && setOpen(false)} labelledBy={titleId} role="alertdialog">
        <h2 id={titleId} className="font-titulo text-xl font-extrabold">{title}</h2>
        <p className="text-sm text-texto-suave dark:text-noche-suave">{description}</p>
        {error && <p role="alert" className="text-sm font-semibold text-naranja-texto dark:text-naranja-claro">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2.5">
          <button type="button" onClick={() => setOpen(false)} disabled={pending} className={btnSecondary}>Cancelar</button>
          <button type="button" onClick={confirm} disabled={pending}
            className="inline-flex h-11 items-center rounded-[10px] bg-naranja-texto px-4 text-sm font-bold text-white hover:opacity-90 disabled:cursor-wait disabled:opacity-70">
            {pending ? pendingLabel : confirmLabel}
          </button>
        </div>
      </Modal>
    </>
  );
}
