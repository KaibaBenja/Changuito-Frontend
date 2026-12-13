// Texto y formato compartidos entre servidor y cliente.

/** Normaliza texto: minúsculas, quita acentos y tildes. */
export function normalizeText(value: string): string {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

/** Parsea el rol del backend a rol de frontend. */
export function toRole(user: { role?: string | number } | string | number | null): "Admin" | "User" {
  const raw = typeof user === "object" && user !== null ? user.role : user;
  return raw === 1 || String(raw).toLowerCase() === "admin" ? "Admin" : "User";
}

/** Formatea hora "HH:MM:SS" o "HH:MM" a "HH:00" para el backend. */
export function hhmm(time: string): string {
  return time.slice(0, 5);
}
