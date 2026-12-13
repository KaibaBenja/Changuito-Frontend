"use client";

import { useEffect, useState } from "react";

/** Mensaje corto que aparece abajo y se va solo. Devuelve [mensaje, mostrar]. */
export function useToast(duration = 3200) {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), duration);
    return () => clearTimeout(timer);
  }, [message, duration]);

  return [message, setMessage] as const;
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="status" className="toast fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] left-1/2 w-max max-w-[calc(100vw-2rem)] md:bottom-6 md:max-w-md z-[1000] flex items-center gap-2.5 rounded-xl bg-texto dark:bg-sombra px-4.5 py-3.5 text-sm text-white shadow-lg">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#E7B466" strokeWidth="2.4"
        strokeLinecap="round" aria-hidden="true" className="shrink-0"><path d="m5 12 5 5 9-10" /></svg>
      {message}
    </div>
  );
}
