"use client";

import { useSyncExternalStore } from "react";
import { SAMPLE_SUGGESTIONS, SUGGESTION_STATUS, type Suggestion } from "@/lib/sugerencias";

// Mientras no esté conectado el backend, las sugerencias se guardan en este navegador.

const KEY = "changuito_sugerencias";
const listeners = new Set<() => void>();
let cache: Suggestion[] | null = null;

function read(): Suggestion[] {
  if (cache) return cache;
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? "null");
    cache = Array.isArray(stored) ? (stored as Suggestion[]) : SAMPLE_SUGGESTIONS;
  } catch {
    cache = SAMPLE_SUGGESTIONS;
  }
  return cache;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function addSuggestion(data: Pick<Suggestion, "priceId" | "newValue" | "description">) {
  cache = [
    { ...data, id: crypto.randomUUID(), status: SUGGESTION_STATUS.pending, createdAt: new Date().toISOString() },
    ...read(),
  ];
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // Sin espacio o almacenamiento bloqueado: queda solo en memoria
  }
  listeners.forEach((l) => l());
}

/** Las sugerencias del usuario, o null mientras se renderiza en el servidor. */
export function useSuggestions(): Suggestion[] | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
