import { Suspense } from "react";
import type { Metadata } from "next";
import { resolveReportAction } from "../actions";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { Pagination } from "@/components/admin/Pagination";
import { ResolveButtons } from "@/components/admin/ResolveButtons";
import { SectionSkeleton } from "@/components/admin/Skeletons";
import { Toolbar } from "@/components/admin/Toolbar";
import { Badge, cellClass, DataTable, EmptyRows, Panel, rowClass } from "@/components/admin/ui";
import {
  formatMoney,
  formatWhen,
  matchesQuery,
  paginate,
  readListParams,
  REPORT_STATUS_LABEL,
  type RawSearchParams,
  type ReportStatus,
} from "@/lib/admin";
import { getAdminReports, requireAdmin } from "@/lib/admin.server";

export const metadata: Metadata = { title: "Reportes · Panel admin · Changuito" };

const FILTERS = [
  { value: "Pending", label: "Pendiente" },
  { value: "Approved", label: "Aceptado" },
  { value: "Rejected", label: "Rechazado" },
];

const statusTone: Record<ReportStatus, "mustard" | "green" | "red"> = {
  Pending: "mustard",
  Approved: "green",
  Rejected: "red",
};

export default function AdminReportsPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  return (
    <Suspense fallback={<SectionSkeleton title="Gestión de reportes" />}>
      <Reports searchParams={searchParams} />
    </Suspense>
  );
}

async function Reports({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  await requireAdmin();
  const params = readListParams(await searchParams);
  const all = await getAdminReports();

  const view = paginate(
    all.filter((r) => (!params.f || r.status === params.f) && matchesQuery(params.q, r.productName, r.userName, r.retailName)),
    params.page,
  );

  return (
    <>
      <AdminHeader title="Gestión de reportes" />
      <Panel>
        <Toolbar placeholder="Buscar producto o usuario…" filterLabel="Estado" filters={FILTERS} />
        <DataTable
          caption="Reportes de precios enviados por los usuarios"
          heads={["Producto", "Supermercado · sucursal", "Publicado", "Sugerido", "Descripción", "Estado", "Acciones"]}
          empty={view.items.length === 0 ? <EmptyRows /> : undefined}
        >
          {view.items.map((r) => (
            <tr key={r.id} className={rowClass}>
              <th scope="row" className={`${cellClass} font-semibold`}>{r.productName}</th>
              <td className={`${cellClass} text-[13px] text-texto-suave dark:text-noche-suave`}>{r.retailName}</td>
              <td className={cellClass}>{r.currentValue === null ? "Sin precio" : formatMoney(r.currentValue)}</td>
              <td className={cellClass}><Badge tone="mustard">{formatMoney(r.newValue)}</Badge></td>
              <td className={`${cellClass} max-w-64 text-[13px] text-texto-suave dark:text-noche-suave`}>
                {r.description || "—"} · {r.userName}, {formatWhen(r.createdAt)}
              </td>
              <td className={cellClass}><Badge tone={statusTone[r.status]}>{REPORT_STATUS_LABEL[r.status]}</Badge></td>
              <td className={cellClass}>
                {r.status === "Pending" && (
                  <ResolveButtons
                    accept={resolveReportAction.bind(null, r.id, true)}
                    reject={resolveReportAction.bind(null, r.id, false)}
                  />
                )}
              </td>
            </tr>
          ))}
        </DataTable>
        <Pagination page={view.page} totalPages={view.totalPages} total={view.total} basePath="/admin/reportes" params={params} />
      </Panel>
    </>
  );
}
