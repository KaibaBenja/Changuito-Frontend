// Tipos y utilidades de comercios (seguros para servidor y cliente).
// Las consultas a la API viven en lib/comercios.server.ts.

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
  /** Identificador único para listas/mapa cuando un comercio tiene más de una sucursal/dirección. */
  markerKey?: string;
  name: string;
  chain?: string;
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

/** Normaliza TimeOnly de .NET ("08:00:00") a "08:00". */
export function formatScheduleTime(time: string): string {
  const parts = time.split(":");
  if (parts.length >= 2) {
    return `${parts[0].padStart(2, "0")}:${parts[1].padStart(2, "0")}`;
  }
  return time;
}

export function hasValidCoords(retail: Retail): boolean {
  const lat = Number(retail.address.latitude);
  const lng = Number(retail.address.longitude);
  return retail.address.latitude.trim() !== "" && retail.address.longitude.trim() !== ""
    && Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
}

export function retailCoords(retail: Retail) {
  if (!hasValidCoords(retail)) return CORRIENTES_CENTER;
  return { lat: Number(retail.address.latitude), lng: Number(retail.address.longitude) };
}

export function retailAddress(retail: Retail) {
  const street = retail.address.streetName.trim();
  if (!street) return "Dirección no disponible";
  return retail.address.retailNumberStreet > 0
    ? `${street} ${retail.address.retailNumberStreet}`
    : street;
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
    return { open: true, label: `Abierto · hasta las ${formatScheduleTime(today.closing)}` };
  }
  if (today && minutes < toMinutes(today.opening)) {
    return { open: false, label: `Cerrado · abre ${formatScheduleTime(today.opening)}` };
  }
  for (let i = 1; i <= 7; i++) {
    const next = retail.schedules.find((s) => s.day === (now.getDay() + i) % 7);
    if (next) return { open: false, label: `Cerrado · abre ${i === 1 ? "mañana " : ""}${formatScheduleTime(next.opening)}` };
  }
  return { open: false, label: "Cerrado" };
}

const DAY_NAMES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

/** Horarios agrupados para mostrar: [{ label: "Lunes a viernes", hours: "08:00 – 22:00" }, …] */
export function scheduleRows(retail: Retail): { label: string; hours: string }[] {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const hoursOf = (day: number) => {
    const s = retail.schedules.find((x) => x.day === day);
    return s ? `${formatScheduleTime(s.opening)} – ${formatScheduleTime(s.closing)}` : "Cerrado";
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
