"use client";

import { useSyncExternalStore } from "react";

// Hora actual que se actualiza cada minuto.
// En el servidor devuelve null: así lo que depende de la hora (abierto/cerrado)
// se calcula con la hora del navegador del usuario y no hay diferencias al hidratar.

let now = new Date();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!timer) {
    now = new Date();
    timer = setInterval(() => {
      now = new Date();
      listeners.forEach((l) => l());
    }, 60_000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

export function useNow(): Date | null {
  return useSyncExternalStore(subscribe, () => now, () => null);
}
