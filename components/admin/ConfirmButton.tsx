"use client";

import { useId, useState, useTransition } from "react";
import { Modal } from "@/components/ui/Modal";
import type { ActionResult } from "@/lib/admin";
import { useAdminToast } from "./AdminToast";
import { btnRowDanger, btnSecondary } from "./ui";

/** Botón "Eliminar" con confirmación. El borrado en el backend es lógico (no se pierde el historial). */
export function ConfirmButton({ label = "Eliminar", title, description, confirmLabel = "Sí, eliminar", action }: {
  label?: string;
  title: string;
  description: string;
  confirmLabel?: string;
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
      }
    });
  }

  return (
    <>
      <button type="button" className={btnRowDanger} onClick={() => { setError(null); setOpen(true); }}>{label}</button>
      <Modal open={open} onClose={() => !pending && setOpen(false)} labelledBy={titleId} role="alertdialog">
        <h2 id={titleId} className="font-titulo text-xl font-extrabold">{title}</h2>
        <p className="text-sm text-texto-suave dark:text-noche-suave">{description}</p>
        {error && <p role="alert" className="text-sm font-semibold text-naranja-texto dark:text-naranja-claro">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2.5">
          <button type="button" onClick={() => setOpen(false)} disabled={pending} className={btnSecondary}>Cancelar</button>
          <button type="button" onClick={confirm} disabled={pending}
            className="inline-flex h-11 items-center rounded-[10px] bg-naranja-texto px-4 text-sm font-bold text-white hover:opacity-90 disabled:cursor-wait disabled:opacity-70">
            {pending ? "Eliminando…" : confirmLabel}
          </button>
        </div>
      </Modal>
    </>
  );
}
