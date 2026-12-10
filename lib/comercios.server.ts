import "server-only";
import { redirect } from "next/navigation";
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

function mapRetail(dto: RetailDto, address?: AddressDto, reviews: Review[] = []): Retail {
  const retailReviews = reviews.filter((r) => r.retailId === dto.id);
  const averageScore = retailReviews.length
    ? retailReviews.reduce((sum, r) => sum + r.score, 0) / retailReviews.length
    : 0;

  return {
    id: dto.id,
    name: dto.name,
    zone: dto.zone,
    url: (dto.url ?? dto.URL) || undefined,
    dataSource: dto.dataSource || undefined,
    address: mapAddress(address),
    schedules: (dto.schedules ?? []).map(mapSchedule),
    averageScore,
    reviewsCount: retailReviews.length,
  };
}

async function fetchAddressesSafe(): Promise<AddressDto[]> {
  try {
    return await apiFetch<AddressDto[]>("/api/addresses");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/salir");
    return [];
  }
}

async function fetchReviewsSafe(): Promise<Review[]> {
  try {
    const dtos = await apiFetch<ReviewDto[]>("/api/reviews");
    return dtos.map(mapReview);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/salir");
    return [];
  }
}

export async function getRetails(): Promise<Retail[]> {
  if (!(await getToken())) redirect("/login");

  try {
    const [retails, addresses, reviews] = await Promise.all([
      apiFetch<RetailDto[]>("/api/retails"),
      fetchAddressesSafe(),
      fetchReviewsSafe(),
    ]);
    const addressByRetail = new Map(addresses.map((a) => [a.retailId, a]));
    return retails.map((r) => mapRetail(r, addressByRetail.get(r.id), reviews));
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/salir");
    throw error;
  }
}

export async function getRetailById(id: string): Promise<Retail | null> {
  if (!(await getToken())) redirect("/login");
  if (!UUID_REGEX.test(id)) return null;

  try {
    const [retail, addresses, reviews] = await Promise.all([
      apiFetch<RetailDto>(`/api/retails/${id}`),
      fetchAddressesSafe(),
      fetchReviewsSafe(),
    ]);
    const address = addresses.find((a) => a.retailId === retail.id);
    return mapRetail(retail, address, reviews);
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) redirect("/salir");
      if (error.status === 403 || error.status === 404) return null;
    }
    throw error;
  }
}

export async function getReviews(retailId: string): Promise<Review[]> {
  if (!(await getToken())) redirect("/login");
  if (!UUID_REGEX.test(retailId)) return [];

  const allReviews = await fetchReviewsSafe();
  return allReviews
    .filter((r) => r.retailId === retailId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
