import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ApiError, apiFetch } from "./api";
import {
  formatWhen,
  matchesQuery,
  parseApiDate,
  parseReportStatus,
  todayWeekday,
  type AdminCategory,
  type AdminPrice,
  type AdminProduct,
  type AdminReport,
  type AdminRetail,
  type AdminSchedule,
  type AdminUser,
} from "./admin";
import { getCategories, getProducts, invalidateBestPricesCache } from "./catalogo.server";
import { getCurrentUser, type CurrentUser } from "./user";

// ---------- Acceso ----------

/**
 * Deja pasar solo a administradores. Si no hay sesión, getCurrentUser manda al login;
 * si el usuario no es Admin, vuelve al inicio. El backend valida el rol en cada pedido igual.
 */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (user.role !== "Admin") redirect("/");
  return user;
}

// ---------- DTOs del backend ----------

type ReportDto = {
  id: string;
  status: number | string;
  description?: string | null;
  newValue: number;
  userName?: string | null;
  currentPriceValue?: number | null;
  productName?: string | null;
  retailName?: string | null;
  resolvedAtUtc?: string | null;
  resolvedByUserName?: string | null;
  createdAt: string;
};

type UserDto = {
  id: string;
  name: string;
  lastName: string;
  email: string;
  roleName?: string | null;
  role?: { nameRol?: string | number } | string | number | null;
  createdAt: string;
};

type ScheduleDto = { id: string; day: number | string; opening: string; closing: string };

type RetailDto = {
  id: string;
  name: string;
  zone: string;
  dataSource?: string | null;
  url?: string | null;
  URL?: string | null;
  schedules?: ScheduleDto[] | null;
};

type AddressDto = {
  id: string;
  latitude: string;
  longitude: string;
  streetName: string;
  retailNumberStreet: number;
  retailId: string;
};

type MapDto = { retailId: string; chain?: string | null };

type PriceDto = {
  id: string;
  value: number;
  source: string;
  quantity: string;
  retailId: string;
  retailName?: string | null;
  productId: string;
  productName?: string | null;
  createdAt: string;
  lastModifiedAt?: string | null;
};

export type ImportRunDto = {
  id: string;
  source: string;
  startedAt: string;
  finishedAt?: string | null;
  runStatus: string;
  pricesCreated: number;
  productsCreated: number;
  unmatched: number;
  errorMessage?: string | null;
};

const DAY_NAMES = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

function parseDay(day: number | string): number {
  if (typeof day === "number") return day;
  const n = Number(day);
  return Number.isNaN(n) ? Math.max(DAY_NAMES.indexOf(day.toLowerCase()), 0) : n;
}

const hhmm = (time: string) => time.split(":").slice(0, 2).join(":");

// ---------- Categorías y productos ----------

export async function getAdminCategories(): Promise<AdminCategory[]> {
  const [categories, products] = await Promise.all([getCategories(), getProducts()]);
  const counts = new Map<string, number>();
  for (const p of products) counts.set(p.categoryId, (counts.get(p.categoryId) ?? 0) + 1);
  return categories
    .map((c) => ({ id: c.id, name: c.name, description: c.description ?? "", productsCount: counts.get(c.id) ?? 0 }))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
}

// Precios: se piden una vez y se guardan 60 s en memoria (la lista puede ser enorme por la importación SEPA).
const PRICES_TTL_MS = 60_000;
let pricesCache: { expiresAt: number; items: AdminPrice[] } | null = null;
let pricesInFlight: Promise<AdminPrice[]> | null = null;

export function invalidatePricesCache() {
  pricesCache = null;
  invalidateBestPricesCache();
}

async function loadPrices(): Promise<AdminPrice[]> {
  await connection();
  if (pricesCache && Date.now() < pricesCache.expiresAt) return pricesCache.items;
  if (pricesInFlight) return pricesInFlight;

  pricesInFlight = (async () => {
    const dtos = await apiFetch<PriceDto[]>("/api/prices", { auth: false });
    const items = dtos
      .map<AdminPrice>((p) => ({
        id: p.id,
        value: Number(p.value),
        source: p.source,
        quantity: p.quantity,
        retailId: p.retailId,
        retailName: p.retailName ?? "Comercio",
        productId: p.productId,
        productName: p.productName ?? "Producto",
        updatedAt: p.lastModifiedAt ?? p.createdAt,
      }))
      .sort((a, b) => parseApiDate(b.updatedAt).getTime() - parseApiDate(a.updatedAt).getTime());
    pricesCache = { expiresAt: Date.now() + PRICES_TTL_MS, items };
    return items;
  })();

  try {
    return await pricesInFlight;
  } finally {
    pricesInFlight = null;
  }
}

export async function getAdminPrices(): Promise<AdminPrice[]> {
  return loadPrices();
}

/** Productos filtrados y paginados. El catálogo puede tener ~47.000 productos, por eso se pagina en el servidor. */
export async function getAdminProductsPage(options: { q: string; categoryId: string; page: number; size: number }) {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));

  const filtered = products.filter(
    (p) =>
      (!options.categoryId || p.categoryId === options.categoryId) &&
      matchesQuery(options.q, p.name, p.brand),
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / options.size));
  const page = Math.min(options.page, totalPages);
  const slice = filtered.slice((page - 1) * options.size, page * options.size);

  // En cuántos comercios tiene precio cada producto de la página (si falla, se muestra "—")
  let retailsByProduct: Map<string, Set<string>> | null = null;
  try {
    const prices = await loadPrices();
    const wanted = new Set(slice.map((p) => p.id));
    retailsByProduct = new Map();
    for (const price of prices) {
      if (!wanted.has(price.productId)) continue;
      const set = retailsByProduct.get(price.productId) ?? new Set<string>();
      set.add(price.retailId);
      retailsByProduct.set(price.productId, set);
    }
  } catch {
    retailsByProduct = null;
  }

  const items: AdminProduct[] = slice.map((p) => ({
    id: p.id,
    name: p.name,
    brand: p.brand,
    unitOfMeasurement: p.unitOfMeasurement,
    image: p.image,
    description: p.description ?? "",
    categoryId: p.categoryId,
    categoryName: p.categoryName ?? categoryName.get(p.categoryId) ?? "—",
    retailsCount: retailsByProduct ? (retailsByProduct.get(p.id)?.size ?? 0) : null,
  }));

  return { items, total: filtered.length, page, totalPages, categories };
}

// ---------- Supermercados ----------

export async function getAdminRetails(): Promise<AdminRetail[]> {
  const [retails, addresses, mapItems] = await Promise.all([
    apiFetch<RetailDto[]>("/api/retails", { auth: false }),
    apiFetch<AddressDto[]>("/api/addresses", { auth: false }).catch(() => [] as AddressDto[]),
    apiFetch<MapDto[]>("/api/retails/map", { auth: false }).catch(() => [] as MapDto[]),
  ]);

  const addressByRetail = new Map(addresses.map((a) => [a.retailId, a]));
  const chainByRetail = new Map(mapItems.map((m) => [m.retailId, m.chain ?? ""]));
  const today = todayWeekday();

  return retails
    .map<AdminRetail>((r) => {
      const address = addressByRetail.get(r.id);
      const schedules: AdminSchedule[] = (r.schedules ?? []).map((s) => ({
        id: s.id,
        day: parseDay(s.day),
        opening: hhmm(s.opening),
        closing: hhmm(s.closing),
      }));
      const todaySchedule = schedules.find((s) => s.day === today);
      return {
        id: r.id,
        name: r.name,
        chain: chainByRetail.get(r.id) || "",
        zone: r.zone,
        dataSource: r.dataSource ?? "",
        url: (r.url ?? r.URL) || "",
        addressId: address?.id,
        street: address?.streetName ?? "",
        streetNumber: Number(address?.retailNumberStreet ?? 0),
        latitude: address?.latitude ?? "",
        longitude: address?.longitude ?? "",
        schedules,
        todayHours: todaySchedule ? `${todaySchedule.opening}–${todaySchedule.closing}` : "Cerrado",
      };
    })
    .sort((a, b) => (a.chain || a.name).localeCompare(b.chain || b.name, "es") || a.name.localeCompare(b.name, "es"));
}

// ---------- Reportes ----------

function mapReport(dto: ReportDto): AdminReport {
  return {
    id: dto.id,
    status: parseReportStatus(dto.status),
    productName: dto.productName ?? "Producto",
    retailName: dto.retailName ?? "Comercio",
    currentValue: dto.currentPriceValue ?? null,
    newValue: Number(dto.newValue),
    description: dto.description ?? "",
    userName: dto.userName?.trim() || "usuario",
    createdAt: dto.createdAt,
    resolvedAt: dto.resolvedAtUtc ?? undefined,
    resolvedBy: dto.resolvedByUserName ?? undefined,
  };
}

/** Todos los reportes (siendo Admin el backend devuelve los de todos), pendientes primero y luego los más nuevos. */
export async function getAdminReports(): Promise<AdminReport[]> {
  const dtos = await apiFetch<ReportDto[]>("/api/reports");
  return dtos.map(mapReport).sort((a, b) => {
    if ((a.status === "Pending") !== (b.status === "Pending")) return a.status === "Pending" ? -1 : 1;
    return parseApiDate(b.createdAt).getTime() - parseApiDate(a.createdAt).getTime();
  });
}

/** Cantidad de reportes pendientes (para el contador del menú). 0 si falla. */
export async function getPendingReportsCount(): Promise<number> {
  try {
    return (await apiFetch<ReportDto[]>("/api/reports/pending")).length;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/salir");
    return 0;
  }
}

// ---------- Usuarios ----------

function isAdminUser(user: UserDto): boolean {
  const raw = typeof user.role === "object" && user.role !== null ? user.role.nameRol : (user.role ?? user.roleName);
  return raw === 1 || String(raw).toLowerCase() === "admin";
}

export async function getAdminUsers(): Promise<AdminUser[]> {
  const [users, lists] = await Promise.all([
    apiFetch<UserDto[]>("/api/users"),
    apiFetch<{ userId: string }[]>("/api/shoppinglists").catch(() => [] as { userId: string }[]),
  ]);
  const listsByUser = new Map<string, number>();
  for (const l of lists) listsByUser.set(l.userId, (listsByUser.get(l.userId) ?? 0) + 1);

  return users
    .map<AdminUser>((u) => ({
      id: u.id,
      name: u.name,
      lastName: u.lastName,
      email: u.email,
      isAdmin: isAdminUser(u),
      createdAt: u.createdAt,
      listsCount: listsByUser.get(u.id) ?? 0,
    }))
    .sort((a, b) => parseApiDate(b.createdAt).getTime() - parseApiDate(a.createdAt).getTime());
}

// ---------- Dashboard ----------

export type ActivityItem = { id: string; text: string; time: string; at: number; tone: "info" | "ok" | "error" };

export type DashboardData = {
  users: { total: number; thisWeek: number };
  products: { total: number; categories: number };
  retails: { chains: number; branches: number; hint: string };
  pendingReports: number;
  activity: ActivityItem[];
};

export async function getDashboardData(): Promise<DashboardData> {
  const [users, productsTotal, categories, retails, reports, runs] = await Promise.all([
    getAdminUsers(),
    getProducts().then((p) => p.length),
    getCategories(),
    getAdminRetails(),
    getAdminReports(),
    apiFetch<ImportRunDto[]>("/api/imports/runs?take=10").catch(() => [] as ImportRunDto[]),
  ]);

  const weekAgo = Date.now() - 7 * 86_400_000;
  const thisWeek = users.filter((u) => parseApiDate(u.createdAt).getTime() >= weekAgo).length;

  const chains = new Set(retails.map((r) => r.chain || r.name)).size;
  const bySource = new Map<string, number>();
  for (const r of retails) {
    const key = r.dataSource || "Sin definir";
    bySource.set(key, (bySource.get(key) ?? 0) + 1);
  }
  const hint = [...bySource.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([source, count]) => `${count} ${source}`)
    .join(", ");

  const activity: ActivityItem[] = [];
  for (const r of reports) {
    activity.push({
      id: `rep-${r.id}`,
      text: `${r.userName} reportó un precio de ${r.productName} en ${r.retailName}`,
      time: formatWhen(r.createdAt),
      at: parseApiDate(r.createdAt).getTime(),
      tone: "info",
    });
    if (r.resolvedAt && r.status !== "Pending") {
      const accepted = r.status === "Approved";
      activity.push({
        id: `res-${r.id}`,
        text: `${r.resolvedBy ?? "Un administrador"} ${accepted ? "aceptó" : "rechazó"} el reporte de ${r.productName}`,
        time: formatWhen(r.resolvedAt),
        at: parseApiDate(r.resolvedAt).getTime(),
        tone: accepted ? "ok" : "error",
      });
    }
  }
  for (const run of runs) {
    const status = run.runStatus.toLowerCase();
    if (status === "running" || status === "skipped") continue;
    const failed = status === "failed";
    const partial = status === "partiallysucceeded";
    activity.push({
      id: `run-${run.id}`,
      text: failed
        ? `La importación ${run.source} falló${run.errorMessage ? `: ${run.errorMessage.slice(0, 90)}` : ""}`
        : `Importación ${run.source}${partial ? " con avisos" : ""}: ${run.pricesCreated} precios nuevos, ${run.productsCreated} productos nuevos`,
      time: formatWhen(run.finishedAt ?? run.startedAt),
      at: parseApiDate(run.finishedAt ?? run.startedAt).getTime(),
      tone: failed || partial ? "error" : "ok",
    });
  }
  activity.sort((a, b) => b.at - a.at);

  return {
    users: { total: users.length, thisWeek },
    products: { total: productsTotal, categories: categories.length },
    retails: { chains, branches: retails.length, hint: hint || "Sin datos" },
    pendingReports: reports.filter((r) => r.status === "Pending").length,
    activity: activity.slice(0, 8),
  };
}
