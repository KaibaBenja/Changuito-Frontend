// Formatos para mostrar datos (se usan en el servidor y en el cliente)

import { parseApiDate } from "./admin";

const pesos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

/** 95000 → "$ 95.000" */
export function formatPrice(value: number): string {
  return pesos.format(value);
}

/** Límite seguro de precios: compatible con decimal(18, 2) del backend y precisión de Number en JS. */
export const MAX_PRICE = 999_999_999_999.99;

/** "95.000", "95000" o "95000,50" → 95000 / 95000.5. Devuelve NaN si no es un número. */
export function parsePrice(text: string): number {
  const clean = text.replace(/\$|\s/g, "");
  // Si hay coma, es formato AR: el punto es separador de miles, la coma es decimal
  if (clean.includes(",")) {
    // Reemplazar coma por punto, luego quitar puntos de miles (seguidos de 3 dígitos)
    let result = clean.replace(",", ".");
    // Quitar punto de miles si va seguido de 3 dígitos y no es el decimal final
    result = result.replace(/\.[0-9]{3}(?![0-9])/g, "");
    return result === "" ? NaN : Number(result);
  }
  // Sin coma: el punto puede ser decimal o de miles
  // Si el punto va seguido de 3 o más dígitos, es separador de miles (ej: "95.000")
  // Si va seguido de 1 o 2 dígitos, es decimal (ej: "12.5")
  if (clean.includes(".")) {
    const antesDespues = clean.split(".");
    if (antesDespues[1] && antesDespues[1].length >= 3) {
      // Punto de miles: quitarlo
      return clean.replace(/\./g, "") === "" ? NaN : Number(clean.replace(/\./g, ""));
    }
    // Punto decimal: mantenerlo
    return clean === "" ? NaN : Number(clean);
  }
  return clean === "" ? NaN : Number(clean);
}

/**
 * Valida un precio ingresado por el usuario con las mismas reglas que FluentValidation
 * en el backend (PrecisionScale(18, 2) y no negativo / mayor a 0).
 */
export function validatePrice(
  text: string,
  options: { allowZero?: boolean; requiredMessage?: string } = {},
): { value: number; error: null } | { value: null; error: string } {
  const { allowZero = true, requiredMessage = "Ingresá un precio de referencia." } = options;
  const clean = text.replace(/\$|\s/g, "").replace(/\./g, "").replace(",", ".");
  if (clean === "") return { value: null, error: requiredMessage };

  const value = Number(clean);
  if (!Number.isFinite(value)) return { value: null, error: requiredMessage };

  if (allowZero ? value < 0 : value <= 0) {
    return { value: null, error: allowZero ? "El precio no puede ser negativo." : "El precio debe ser mayor a 0." };
  }

  const [, decimals] = clean.split(".");
  if (decimals && decimals.replace(/0+$/, "").length > 2) {
    return { value: null, error: "Usá como máximo 2 decimales." };
  }

  if (value > MAX_PRICE) {
    return { value: null, error: "El monto es demasiado grande (máximo $ 999.999.999.999,99)." };
  }

  return { value, error: null };
}

/** Fecha relativa corta: "hoy, 10:12", "ayer", "2 dic." */
export function formatRelativeDate(iso: string): string {
  const date = parseApiDate(iso);
  const today = new Date();
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(today) - startOfDay(date)) / 86_400_000);

  if (days === 0) {
    return `hoy, ${date.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}`;
  }
  if (days === 1) return "ayer";
  return date.toLocaleDateString("es-AR", { day: "numeric", month: "short" });
}

/** "8 dic. 2026" */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", year: "numeric" }).format(parseApiDate(iso));
}

/** "8 dic., 10:12" */
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("es-AR", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(parseApiDate(iso));
}

/** 1 → "1 producto", 3 → "3 productos" */
export function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

/** 0.45 → "450 m", 2.31 → "2,3 km" */
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1).replace(".", ",")} km`;
}

/** "Laura Pérez" → "LP" */
export function initials(name: string): string {
  return name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");
}
