// Comercios (Retail), con su dirección, horarios y reseñas.
// Por ahora son datos de ejemplo (nombres ficticios): cuando el backend tenga
// los endpoints, cada función pasa a ser un apiFetch (ver los TODO).
// Los campos siguen las entidades Retail, Address, Schedule y Review del backend.

export type Address = {
  latitude: string;
  longitude: string;
  streetName: string;
  retailNumberStreet: number;
};

export type Schedule = {
  /** Igual que DayOfWeek de .NET y Date.getDay(): 0 = domingo … 6 = sábado. */
  day: number;
  /** "08:00" */
  opening: string;
  /** "22:00" */
  closing: string;
};

export type Retail = {
  id: string;
  name: string;
  zone: string;
  url?: string;
  dataSource?: string;
  address: Address;
  schedules: Schedule[];
  /** Promedio de las reseñas (0 si no tiene). */
  averageScore: number;
  reviewsCount: number;
};

export type Review = {
  id: string;
  retailId: string;
  userName: string;
  score: number;
  commentary?: string;
  createdAt: string;
};

/** Centro de Corrientes: se usa cuando no tenemos la ubicación del usuario. */
export const CORRIENTES_CENTER = { lat: -27.4692, lng: -58.8306 };

function week(weekdays: [string, string], saturday: [string, string], sunday?: [string, string]): Schedule[] {
  const days: Schedule[] = [1, 2, 3, 4, 5].map((day) => ({ day, opening: weekdays[0], closing: weekdays[1] }));
  days.push({ day: 6, opening: saturday[0], closing: saturday[1] });
  if (sunday) days.push({ day: 0, opening: sunday[0], closing: sunday[1] });
  return days;
}

const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

const RETAILS: Omit<Retail, "averageScore" | "reviewsCount">[] = [
  {
    id: "r1", name: "Súper del Centro", zone: "Centro", url: "https://example.com", dataSource: "API",
    address: { latitude: "-27.4624", longitude: "-58.8321", streetName: "Av. Maipú", retailNumberStreet: 2350 },
    schedules: week(["08:00", "22:00"], ["08:00", "22:00"], ["09:00", "21:00"]),
  },
  {
    id: "r2", name: "Autoservicio Junín", zone: "Centro", dataSource: "Web scraping",
    address: { latitude: "-27.4673", longitude: "-58.8288", streetName: "Junín", retailNumberStreet: 1450 },
    schedules: week(["08:00", "21:30"], ["08:00", "21:30"], ["09:00", "13:00"]),
  },
  {
    id: "r3", name: "Mercado Costanera", zone: "Costanera", url: "https://example.com", dataSource: "Carga manual",
    address: { latitude: "-27.4589", longitude: "-58.8402", streetName: "Av. Costanera", retailNumberStreet: 820 },
    schedules: week(["08:30", "21:00"], ["08:30", "21:00"]),
  },
  {
    id: "r4", name: "Hiper Norte", zone: "Barrio Norte", dataSource: "API",
    address: { latitude: "-27.4562", longitude: "-58.8205", streetName: "Av. Independencia", retailNumberStreet: 3100 },
    schedules: week(["08:00", "22:00"], ["08:00", "22:00"], ["08:00", "22:00"]),
  },
  {
    id: "r5", name: "Súper San Martín", zone: "San Martín", dataSource: "Web scraping",
    address: { latitude: "-27.4801", longitude: "-58.8152", streetName: "Av. 3 de Abril", retailNumberStreet: 1980 },
    schedules: week(["07:30", "21:00"], ["08:00", "14:00"]),
  },
  {
    id: "r6", name: "Almacén Mayorista Sur", zone: "Ruta 12", dataSource: "Carga manual",
    address: { latitude: "-27.4926", longitude: "-58.8027", streetName: "Ruta Nacional 12 km", retailNumberStreet: 1032 },
    schedules: week(["08:00", "20:00"], ["08:00", "13:00"]),
  },
];

// Reseñas de ejemplo
const REVIEWS: Review[] = [
  { id: "rv1", retailId: "r1", userName: "Laura P.", score: 5, commentary: "Buenos precios en almacén y siempre hay stock.", createdAt: daysAgo(2) },
  { id: "rv2", retailId: "r1", userName: "Martín G.", score: 4, commentary: "Mucha gente a la tarde, pero las cajas rápidas ayudan.", createdAt: daysAgo(6) },
  { id: "rv3", retailId: "r2", userName: "Sofía R.", score: 3, commentary: "Precios bien, poca variedad en lácteos.", createdAt: daysAgo(4) },
  { id: "rv4", retailId: "r4", userName: "Diego A.", score: 5, commentary: "Abierto los domingos, eso salva.", createdAt: daysAgo(1) },
  { id: "rv5", retailId: "r4", userName: "Carla M.", score: 4, commentary: "Estacionamiento cómodo y buena atención.", createdAt: daysAgo(9) },
  { id: "rv6", retailId: "r5", userName: "Ana L.", score: 2, commentary: "Algunos precios de la góndola no coincidían con la caja.", createdAt: daysAgo(12) },
];

function withScore(retail: Omit<Retail, "averageScore" | "reviewsCount">): Retail {
  const reviews = REVIEWS.filter((r) => r.retailId === retail.id);
  const averageScore = reviews.length ? reviews.reduce((sum, r) => sum + r.score, 0) / reviews.length : 0;
  return { ...retail, averageScore, reviewsCount: reviews.length };
}

// TODO: apiFetch<Retail[]>("/retails")
export async function getRetails(): Promise<Retail[]> {
  return RETAILS.map(withScore);
}

// TODO: apiFetch<Retail>(`/retails/${id}`) (devolver null si responde 404)
export async function getRetailById(id: string): Promise<Retail | null> {
  const retail = RETAILS.find((r) => r.id === id);
  return retail ? withScore(retail) : null;
}

// TODO: apiFetch<Review[]>(`/retails/${retailId}/reviews`)
export async function getReviews(retailId: string): Promise<Review[]> {
  return REVIEWS.filter((r) => r.retailId === retailId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// ---------- Utilidades (se usan en el servidor y en el cliente) ----------

export function retailCoords(retail: Retail) {
  return { lat: Number(retail.address.latitude), lng: Number(retail.address.longitude) };
}

export function retailAddress(retail: Retail) {
  return `${retail.address.streetName} ${retail.address.retailNumberStreet}`;
}

export function directionsUrl(retail: Retail) {
  const { lat, lng } = retailCoords(retail);
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + (m || 0);
};

/** "Abierto · hasta las 22:00" / "Cerrado · abre mañana 08:00" */
export function retailStatus(retail: Retail, now: Date): { open: boolean; label: string } {
  const minutes = now.getHours() * 60 + now.getMinutes();
  const today = retail.schedules.find((s) => s.day === now.getDay());
  if (today && minutes >= toMinutes(today.opening) && minutes < toMinutes(today.closing)) {
    return { open: true, label: `Abierto · hasta las ${today.closing}` };
  }
  if (today && minutes < toMinutes(today.opening)) {
    return { open: false, label: `Cerrado · abre ${today.opening}` };
  }
  for (let i = 1; i <= 7; i++) {
    const next = retail.schedules.find((s) => s.day === (now.getDay() + i) % 7);
    if (next) return { open: false, label: `Cerrado · abre ${i === 1 ? "mañana " : ""}${next.opening}` };
  }
  return { open: false, label: "Cerrado" };
}

const DAY_NAMES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

/** Horarios agrupados para mostrar: [{ label: "Lunes a viernes", hours: "08:00 – 22:00" }, …] */
export function scheduleRows(retail: Retail): { label: string; hours: string }[] {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const hoursOf = (day: number) => {
    const s = retail.schedules.find((x) => x.day === day);
    return s ? `${s.opening} – ${s.closing}` : "Cerrado";
  };
  const rows: { from: number; to: number; hours: string }[] = [];
  for (const day of order) {
    const hours = hoursOf(day);
    const last = rows.at(-1);
    if (last && last.hours === hours) last.to = day;
    else rows.push({ from: day, to: day, hours });
  }
  return rows.map((r) => ({
    label: r.from === r.to ? DAY_NAMES[r.from] : `${DAY_NAMES[r.from]} a ${DAY_NAMES[r.to].toLowerCase()}`,
    hours: r.hours,
  }));
}

/** Distancia en km entre dos puntos (fórmula de haversine). */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = (v: number) => (v * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
