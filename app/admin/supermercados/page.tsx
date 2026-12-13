import { Suspense } from "react";
import type { Metadata } from "next";
import { deleteRetailAction } from "../actions";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { RetailFormDialog } from "@/components/admin/forms";
import { Pagination } from "@/components/admin/Pagination";
import { SectionSkeleton } from "@/components/admin/Skeletons";
import { Toolbar } from "@/components/admin/Toolbar";
import { cellClass, DataTable, EmptyRows, Panel, Pill, rowClass } from "@/components/admin/ui";
import { dataSourceLabel, matchesQuery, paginate, readListParams, type RawSearchParams } from "@/lib/admin";
import { getAdminRetails, requireAdmin } from "@/lib/admin.server";

export const metadata: Metadata = { title: "Supermercados · Panel admin · Changuito" };

export default function AdminRetailsPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  return (
    <Suspense fallback={<SectionSkeleton title="Gestión de supermercados" />}>
      <Retails searchParams={searchParams} />
    </Suspense>
  );
}

async function Retails({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  await requireAdmin();
  const params = readListParams(await searchParams);
  const all = await getAdminRetails();

  // Los filtros salen de las fuentes que realmente existen (Carga manual, API, Web scraping, SEPA…)
  const sources = [...new Set(all.map((r) => r.dataSource.toLowerCase()).filter(Boolean))].sort();
  const view = paginate(
    all.filter(
      (r) =>
        (!params.f || r.dataSource.toLowerCase() === params.f) &&
        matchesQuery(params.q, r.name, r.chain, r.zone, r.street),
    ),
    params.page,
  );

  return (
    <>
      <AdminHeader title="Gestión de supermercados" action={<RetailFormDialog />} />
      <Panel>
        <Toolbar
          placeholder="Buscar supermercado o sucursal…"
          filterLabel="Fuente de datos"
          filters={sources.map((s) => ({ value: s, label: dataSourceLabel(s) }))}
        />
        <DataTable
          caption="Supermercados y sucursales"
          heads={["Supermercado", "Sucursal y dirección", "Zona", "Fuente de datos", "Horario hoy", "Acciones"]}
          empty={view.items.length === 0 ? <EmptyRows /> : undefined}
        >
          {view.items.map((r) => (
            <tr key={r.id} className={rowClass}>
              <th scope="row" className={`${cellClass} font-semibold`}>{r.chain || r.name}</th>
              <td className={cellClass}>
                {[r.chain && r.chain !== r.name ? r.name : "", r.street ? `${r.street}${r.streetNumber ? ` ${r.streetNumber}` : ""}` : ""]
                  .filter(Boolean).join(" · ") || "—"}
              </td>
              <td className={cellClass}>{r.zone}</td>
              <td className={cellClass}>{r.dataSource ? <Pill>{dataSourceLabel(r.dataSource)}</Pill> : "—"}</td>
              <td className={`${cellClass} text-[13px] text-texto-suave dark:text-noche-suave`}>{r.todayHours}</td>
              <td className={cellClass}>
                <div className="flex flex-wrap gap-1.5">
                  <RetailFormDialog retail={r} />
                  <ConfirmButton
                    title="¿Eliminar este supermercado?"
                    description={`«${r.name}» deja de aparecer en el mapa y en las comparaciones. Es un borrado lógico.`}
                    action={deleteRetailAction.bind(null, r.id)}
                  />
                </div>
              </td>
            </tr>
          ))}
        </DataTable>
        <Pagination page={view.page} totalPages={view.totalPages} total={view.total} basePath="/admin/supermercados" params={params} />
      </Panel>
    </>
  );
}
