"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/lib/admin";
import { useAdminToast } from "./AdminToast";
import { btnRowDanger, btnRowOk } from "./ui";

/** Aceptar / Rechazar un reporte pendiente. Al aceptar, el backend crea un precio nuevo. */
export function ResolveButtons({ accept, reject }: {
  accept: () => Promise<ActionResult>;
  reject: () => Promise<ActionResult>;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const toast = useAdminToast();

  function run(action: () => Promise<ActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        if (result.message) toast(result.message);
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-1.5">
        <button type="button" disabled={pending} onClick={() => run(accept)} className={btnRowOk}>Aceptar</button>
        <button type="button" disabled={pending} onClick={() => run(reject)} className={btnRowDanger}>Rechazar</button>
      </div>
      {error && <span role="alert" className="max-w-52 text-xs font-medium text-naranja-texto dark:text-naranja-claro">{error}</span>}
    </div>
  );
}
