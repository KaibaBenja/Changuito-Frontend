import "server-only";
import { ApiError, apiFetch, getToken } from "./api";
import { formatScheduleTime, type Address, type Retail, type Review, type Schedule } from "./comercios";

type ScheduleDto = {
  id: string;
  day: number | string;
  opening: string;
  closing: string;
  retailId: string;
};

type RetailDto = {
  id: string;
  name: string;
  chain?: string | null;
  zone: string;
  dataSource?: string | null;
  url?: string | null;
  URL?: string | null;
  schedules?: ScheduleDto[] | null;
};

type RetailMapDto = {
  retailId: string;
  name: string;
  chain?: string | null;
  zone: string;
  url?: string | null;
  URL?: string | null;
  latitude: number;
  longitude: number;
  address: string;
};

type AddressDto = {
  id: string;
  latitude: string;
  longitude: string;
  streetName: string;
  retailNumberStreet: number;
  retailId: string;
};

type ReviewDto = {
  id: string;
  score: number;
  commentary?: string | null;
  userId: string;
  userName?: string | null;
  retailId: string;
  createdAt: string;
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DAY_MAP: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

function parseDay(day: number | string): number {
  if (typeof day === "number") return day;
  const parsed = Number(day);
  if (!Number.isNaN(parsed)) return parsed;
  return DAY_MAP[day.toLowerCase()] ?? 0;
}

function mapSchedule(dto: ScheduleDto): Schedule {
  return {
    day: parseDay(dto.day),
    opening: formatScheduleTime(dto.opening),
    closing: formatScheduleTime(dto.closing),
  };
}

const EMPTY_ADDRESS: Address = {
  latitude: "",
  longitude: "",
  streetName: "",
  retailNumberStreet: 0,
};

function mapAddress(dto?: AddressDto): Address {
  if (!dto) return EMPTY_ADDRESS;
  return {
    latitude: dto.latitude ?? "",
    longitude: dto.longitude ?? "",
    streetName: dto.streetName ?? "",
    retailNumberStreet: Number(dto.retailNumberStreet ?? 0),
  };
}

function mapReview(dto: ReviewDto): Review {
  return {
    id: dto.id,
    retailId: dto.retailId,
    userName: dto.userName?.trim() || "Usuario",
    score: Number(dto.score),
    commentary: dto.commentary ?? undefined,
    createdAt: dto.createdAt,
  };
}

function reviewStats(retailId: string, reviews: Review[]) {
  const retailReviews = reviews.filter((r) => r.retailId === retailId);
  const averageScore = retailReviews.length
    ? retailReviews.reduce((sum, r) => sum + r.score, 0) / retailReviews.length
    : 0;
  return { averageScore, reviewsCount: retailReviews.length };
}

function mapRetail(dto: RetailDto, address?: AddressDto, reviews: Review[] = [], chainOverride?: string): Retail {
  const { averageScore, reviewsCount } = reviewStats(dto.id, reviews);

  return {
    id: dto.id,
    markerKey: dto.id,
    name: dto.name,
    chain: dto.chain || chainOverride || undefined,
    zone: dto.zone,
    url: (dto.url ?? dto.URL) || undefined,
    dataSource: dto.dataSource || undefined,
    address: mapAddress(address),
    schedules: (dto.schedules ?? []).map(mapSchedule),
    averageScore,
    reviewsCount,
  };
}

async function fetchAddressesSafe(): Promise<AddressDto[]> {
  try {
    return await apiFetch<AddressDto[]>("/api/addresses", { auth: false });
  } catch {
    return [];
  }
}

async function fetchMapSafe(): Promise<RetailMapDto[]> {
  try {
    return await apiFetch<RetailMapDto[]>("/api/retails/map", { auth: false });
  } catch {
    return [];
  }
}

/** Las reseñas requieren sesión; si no hay token devuelve [] sin redirigir. */
async function fetchReviewsSafe(): Promise<Review[]> {
  if (!(await getToken())) return [];
  try {
    const dtos = await apiFetch<ReviewDto[]>("/api/reviews");
    return dtos.map(mapReview);
  } catch {
    return [];
  }
}

/** Lista de comercios activos (GET /api/retails, público). */
export async function getRetails(): Promise<Retail[]> {
  const [retails, addresses, reviews] = await Promise.all([
    apiFetch<RetailDto[]>("/api/retails", { auth: false }),
    fetchAddressesSafe(),
    fetchReviewsSafe(),
  ]);
  const addressByRetail = new Map(addresses.map((a) => [a.retailId, a]));
  return retails.map((r) => mapRetail(r, addressByRetail.get(r.id), reviews));
}

/**
 * Comercios para el mapa usando GET /api/retails/map (público), enriquecidos con
 * horarios desde GET /api/retails y reseñas (si el usuario inició sesión).
 */
export async function getRetailsForMap(): Promise<Retail[]> {
  const [mapItems, retails, reviews] = await Promise.all([
    fetchMapSafe(),
    apiFetch<RetailDto[]>("/api/retails", { auth: false }),
    fetchReviewsSafe(),
  ]);

  if (mapItems.length === 0) {
    const addresses = await fetchAddressesSafe();
    const addressByRetail = new Map(addresses.map((a) => [a.retailId, a]));
    return retails.map((r) => mapRetail(r, addressByRetail.get(r.id), reviews));
  }

  const retailById = new Map(retails.map((r) => [r.id, r]));
  return mapItems.map((m, i) => {
    const details = retailById.get(m.retailId);
    const { averageScore, reviewsCount } = reviewStats(m.retailId, reviews);
    return {
      id: m.retailId,
      markerKey: `${m.retailId}-${i}`,
      name: m.name,
      chain: m.chain || details?.chain || undefined,
      zone: m.zone || details?.zone || "",
      url: (m.url ?? m.URL ?? details?.url ?? details?.URL) || undefined,
      dataSource: details?.dataSource || undefined,
      address: {
        latitude: String(m.latitude),
        longitude: String(m.longitude),
        streetName: m.address ?? "",
        retailNumberStreet: 0,
      },
      schedules: (details?.schedules ?? []).map(mapSchedule),
      averageScore,
      reviewsCount,
    };
  });
}

/** Ficha de un comercio por ID (GET /api/retails/{id}, público). */
export async function getRetailById(id: string): Promise<Retail | null> {
  if (!UUID_REGEX.test(id)) return null;

  try {
    const [retail, addresses, mapItems, reviews] = await Promise.all([
      apiFetch<RetailDto>(`/api/retails/${id}`, { auth: false }),
      fetchAddressesSafe(),
      fetchMapSafe(),
      fetchReviewsSafe(),
    ]);
    const address = addresses.find((a) => a.retailId === retail.id);
    const chain = mapItems.find((m) => m.retailId === retail.id)?.chain ?? undefined;
    return mapRetail(retail, address, reviews, chain);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
      return null;
    }
    throw error;
  }
}

export async function getReviews(retailId: string): Promise<Review[]> {
  if (!UUID_REGEX.test(retailId)) return [];

  const allReviews = await fetchReviewsSafe();
  return allReviews
    .filter((r) => r.retailId === retailId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
