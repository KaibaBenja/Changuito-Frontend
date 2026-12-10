import "server-only";
import { redirect } from "next/navigation";
import { ApiError, apiFetch, getToken, getUserId } from "@/lib/api";
import type { Suggestion, SuggestionStatus } from "@/lib/sugerencias";

type ReportDto = {
  id: string;
  status: number;
  description?: string | null;
  newValue: number;
  userId: string;
  userName?: string | null;
  priceId: string;
  createdAt: string;
};

/** GET /api/reports: el Admin recibe todos; el resto, solo los propios. */
export async function getReports(): Promise<Suggestion[]> {
  if (!(await getToken())) redirect("/login");
  try {
    const dtos = await apiFetch<ReportDto[]>("/api/reports");
    return dtos
      .map((dto) => ({
        id: dto.id,
        priceId: dto.priceId,
        userId: dto.userId,
        userName: dto.userName?.trim() || "Usuario",
        newValue: Number(dto.newValue),
        description: dto.description ?? null,
        status: dto.status as SuggestionStatus,
        createdAt: dto.createdAt,
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/salir");
    throw error;
  }
}

/** Mis sugerencias (si soy Admin la API manda las de todos: se filtran por el usuario del token). */
export async function getMyReports(): Promise<Suggestion[]> {
  const [reports, userId] = await Promise.all([getReports(), getUserId()]);
  return reports.filter((r) => r.userId === userId);
}
