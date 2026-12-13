// Tipos y utilidades del panel de administración (seguros para servidor y cliente).
// Las consultas a la API viven en lib/admin.server.ts y las mutaciones en app/admin/actions.ts.

export const ADMIN_PAGE_SIZE = 15;

/** Zona horaria de Corrientes: así se muestran las fechas aunque el servidor corra en UTC. */
const TIME_ZONE = "America/Argentina/Buenos_Aires";

// ---------- Estados de formularios y acciones ----------

export type FormState = {
  ok: boolean;
  /** Error general (por ejemplo, el backend rechazó la operación). */
  error?: string;
  /** Errores por campo, con las mismas claves que los `name` de los inputs. */
  fieldErrors: Record<string, string>;
  /** Mensaje para el aviso de éxito. */
  message?: string;
};

export const initialFormState: FormState = { ok: false, fieldErrors: {} };

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

// ---------- Entidades ----------

export type AdminCategory = {
  id: string;
  name: string;
  description: string;
  productsCount: number;
};

export type AdminProduct = {
  id: string;
  name: string;
  brand: string;
  unitOfMeasurement: string;
  image: string;
  description: string;
  categoryId: string;
  categoryName: string;
  /** En cuántos comercios tiene precio. null si no se pudo calcular. */
  retailsCount: number | null;
};

export type AdminSchedule = { id: string; day: number; opening: string; closing: string };

export type AdminRetail = {
  id: string;
  name: string;
  chain: string;
  zone: string;
  dataSource: string;
  url: string;
  addressId?: string;
  street: string;
  streetNumber: number;
  latitude: string;
  longitude: string;
  schedules: AdminSchedule[];
  /** "08:00–21:30" o "Cerrado" */
  todayHours: string;
};

export type AdminPrice = {
  id: string;
  value: number;
  source: string;
  quantity: string;
  retailId: string;
  retailName: string;
  productId: string;
  productName: string;
  updatedAt: string;
};

export type ReportStatus = "Pending" | "Approved" | "Rejected";

export type AdminReport = {
  id: string;
  status: ReportStatus;
  productName: string;
  retailName: string;
  currentValue: number | null;
  newValue: number;
  description: string;
  userName: string;
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
};

export type AdminUser = {
  id: string;
  name: string;
  lastName: string;
  email: string;
  isAdmin: boolean;
  createdAt: string;
  listsCount: number;
};

// ---------- Parámetros de las listas (?q=…&f=…&page=…) ----------

export type ListParams = { q: string; f: string; page: number };

export type RawSearchParams = Record<string, string | string[] | undefined>;

export function readListParams(raw: RawSearchParams): ListParams {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const page = Number.parseInt(first(raw.page), 10);
  return { q: first(raw.q).trim(), f: first(raw.f).trim(), page: Number.isFinite(page) && page > 0 ? page : 1 };
}

/** Texto sin tildes ni mayúsculas, para buscar. */
export function normalize(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
}

export function matchesQuery(query: string, ...fields: (string | undefined | null)[]): boolean {
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = normalize(fields.filter(Boolean).join(" "));
  return tokens.every((t) => haystack.includes(t));
}

export function paginate<T>(items: T[], page: number, size = ADMIN_PAGE_SIZE) {
  const totalPages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(page, totalPages);
  return { items: items.slice((current - 1) * size, current * size), page: current, totalPages, total: items.length };
}

// ---------- Formatos ----------

/** El backend manda fechas UTC a veces sin la "Z" final: sin ella el navegador las leería como hora local. */
export function parseApiDate(iso: string): Date {
  return new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(iso) ? iso : `${iso}Z`);
}

const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(d);

/** "hoy 09:15", "ayer", "2 dic." */
export function formatWhen(iso: string): string {
  const date = parseApiDate(iso);
  const now = new Date();
  if (dayKey(date) === dayKey(now)) {
    return `hoy ${new Intl.DateTimeFormat("es-AR", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date)}`;
  }
  if (dayKey(date) === dayKey(new Date(now.getTime() - 86_400_000))) return "ayer";
  return new Intl.DateTimeFormat("es-AR", { timeZone: TIME_ZONE, day: "numeric", month: "short" }).format(date);
}

/** "mar. 2026" */
export function formatMonthYear(iso: string): string {
  return new Intl.DateTimeFormat("es-AR", { timeZone: TIME_ZONE, month: "short", year: "numeric" }).format(parseApiDate(iso));
}

/** Día de la semana de hoy (0 = domingo) en Corrientes. */
export function todayWeekday(): number {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, weekday: "short" }).format(new Date());
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(name);
}

const money = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
const moneyCents = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** 4180 → "$ 4.180"; 4180.5 → "$ 4.180,50" (solo muestra centavos cuando los hay). */
export function formatMoney(value: number): string {
  return Number.isInteger(value) ? money.format(value) : moneyCents.format(value);
}

// ---------- Orígenes de datos y precios ----------

/** Valores que guarda el backend en Retail.DataSource. */
export const DATA_SOURCE_OPTIONS = [
  { value: "Manual", label: "Carga manual" },
  { value: "API", label: "API" },
  { value: "Web scraping", label: "Web scraping" },
] as const;

export function dataSourceLabel(value?: string | null): string {
  if (!value) return "Sin definir";
  return DATA_SOURCE_OPTIONS.find((o) => o.value.toLowerCase() === value.toLowerCase())?.label ?? value;
}

/** Valores que guarda el backend en Price.Source. */
export function priceSourceLabel(source: string): string {
  const key = source.toLowerCase();
  if (key === "manual") return "Carga manual";
  if (key === "acceptedsuggestion") return "Sugerencia aceptada";
  if (key === "sepa") return "SEPA";
  return source;
}

/** Grupo del filtro de precios al que pertenece un origen. */
export function priceSourceGroup(source: string): "manual" | "suggestion" | "import" {
  const key = source.toLowerCase();
  if (key === "manual") return "manual";
  if (key === "acceptedsuggestion") return "suggestion";
  return "import";
}

/** StatusReport del backend: 0 Pending, 1 Aprove, 2 Rejected (puede llegar como número o texto). */
export function parseReportStatus(raw: number | string): ReportStatus {
  if (raw === 1 || String(raw).toLowerCase().startsWith("apr")) return "Approved";
  if (raw === 2 || String(raw).toLowerCase() === "rejected") return "Rejected";
  return "Pending";
}

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  Pending: "Pendiente",
  Approved: "Aceptado",
  Rejected: "Rechazado",
};

export const WEEK_DAYS = [0, 1, 2, 3, 4, 5, 6];
