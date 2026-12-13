// Reportes de precios: tipos y helpers compartidos entre servidor y cliente.
// Los nombres siguen los DTOs del backend (ReportResponseDto / StatusReport).

/** StatusReport del backend: Pending, Aprove y Rejected (el enum se llama Aprove, sin la "d"). */
export type ReportStatus = "Pending" | "Aprove" | "Rejected";

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  Pending: "Pendiente",
  Aprove: "Aprobado",
  Rejected: "Rechazado",
};

/** ReportResponseDto tal como lo serializa ASP.NET (camelCase). */
export type ReportDto = {
  id: string;
  status: number | string;
  description?: string | null;
  newValue: number;
  userId: string;
  userName?: string | null;
  priceId: string;
  currentPriceValue?: number | null;
  productId?: string | null;
  productName?: string | null;
  retailId?: string | null;
  retailName?: string | null;
  resolvedAtUtc?: string | null;
  resolvedByUserId?: string | null;
  resolvedByUserName?: string | null;
  resolutionNote?: string | null;
  generatedPriceId?: string | null;
  createdAt: string;
  lastModifiedAt?: string | null;
};

/** Reporte ya normalizado para la UI. */
export type UserReport = {
  id: string;
  status: ReportStatus;
  description: string;
  newValue: number;
  currentValue: number | null;
  productName: string;
  retailName: string;
  resolutionNote: string;
  resolvedBy: string | null;
  createdAt: string;
  resolvedAt: string | null;
};

/** StatusReport puede llegar como número (0/1/2) o texto ("Pending"/"Aprove"/"Rejected"). */
export function parseReportStatus(raw: number | string): ReportStatus {
  if (raw === 1 || String(raw).toLowerCase().startsWith("apr")) return "Aprove";
  if (raw === 2 || String(raw).toLowerCase() === "rejected") return "Rejected";
  return "Pending";
}

export function mapReport(dto: ReportDto): UserReport {
  return {
    id: dto.id,
    status: parseReportStatus(dto.status),
    description: dto.description ?? "",
    newValue: Number(dto.newValue),
    currentValue: dto.currentPriceValue ?? null,
    productName: dto.productName ?? "Producto",
    retailName: dto.retailName ?? "Comercio",
    resolutionNote: dto.resolutionNote ?? "",
    resolvedBy: dto.resolvedByUserName ?? null,
    createdAt: dto.createdAt,
    resolvedAt: dto.resolvedAtUtc ?? null,
  };
}
