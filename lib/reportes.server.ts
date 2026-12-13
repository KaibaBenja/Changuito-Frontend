import { apiFetch } from "./api";
import { mapReport, type ReportDto, type UserReport } from "./reportes";

/**
 * Reportes del usuario autenticado (GET /api/reports).
 * El backend ya filtra por usuario; para Admin devuelve todos, así que acá
 * filtramos por `userId` para que esta vista sea siempre "Mis reportes".
 * Los más nuevos primero.
 */
export async function getMyReports(userId: string): Promise<UserReport[]> {
  const dtos = await apiFetch<ReportDto[]>("/api/reports");
  return dtos
    .filter((dto) => dto.userId === userId)
    .map(mapReport)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}
