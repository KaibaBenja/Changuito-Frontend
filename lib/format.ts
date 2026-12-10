// Formatos para mostrar datos (se usan en el servidor y en el cliente)

const pesos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

/** 95000 → "$ 95.000" */
export function formatPrice(value: number): string {
  return pesos.format(value);
}

/** "95.000", "95000" o "95000,50" → 95000 / 95000.5. Devuelve NaN si no es un número. */
export function parsePrice(text: string): number {
  const clean = text.replace(/\$|\s/g, "").replace(/\./g, "").replace(",", ".");
  return clean === "" ? NaN : Number(clean);
}

/** Fecha relativa corta: "hoy, 10:12", "ayer", "2 dic." */
export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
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
  return new Date(iso).toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" });
}

/** "8 dic., 10:12" */
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("es-AR", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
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

/** Para buscar sin importar mayúsculas ni acentos: "Café" → "cafe" */
export function normalizeText(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
