"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/lib/admin";
import { useAdminToast } from "./AdminToast";
import { btnRowDanger, btnRowOk } from "./ui";

/** Aprobar / Rechazar un reporte pendiente con un comentario opcional. Al aprobar, el backend crea un precio nuevo. */
export function ResolveButtons({ resolve }: {
  resolve: (accept: boolean, note?: string) => Promise<ActionResult>;
}) {
  const [pending, startTransition] = useTransition();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const toast = useAdminToast();

  function run(accept: boolean) {
    setError(null);
    startTransition(async () => {
      const result = await resolve(accept, note);
      if (result.ok) {
        if (result.message) toast(result.message);
        setNote("");
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <textarea
        value={note}
        maxLength={280}
        rows={2}
        placeholder="Comentario (opcional)"
        aria-label="Comentario de resolución"
        onChange={(e) => setNote(e.target.value)}
        className="w-52 resize-none rounded-md border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-2 py-1 text-xs outline-verde dark:outline-menta focus:outline-2"
      />
      <div className="flex flex-wrap gap-1.5">
        <button type="button" disabled={pending} onClick={() => run(true)} className={btnRowOk}>Aprobar</button>
        <button type="button" disabled={pending} onClick={() => run(false)} className={btnRowDanger}>Rechazar</button>
      </div>
      {error && <span role="alert" className="max-w-52 text-xs font-medium text-naranja-texto dark:text-naranja-claro">{error}</span>}
    </div>
  );
}
