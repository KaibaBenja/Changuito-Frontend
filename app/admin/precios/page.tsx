import { Suspense } from "react";
import type { Metadata } from "next";
import { deletePriceAction } from "../actions";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { PriceFormDialog } from "@/components/admin/forms";
import { Pagination } from "@/components/admin/Pagination";
import { SectionSkeleton } from "@/components/admin/Skeletons";
import { Toolbar } from "@/components/admin/Toolbar";
import { cellClass, DataTable, EmptyRows, Panel, Pill, rowClass } from "@/components/admin/ui";
import {
  formatMoney,
  formatWhen,
  matchesQuery,
  paginate,
  priceSourceGroup,
  priceSourceLabel,
  readListParams,
  type RawSearchParams,
} from "@/lib/admin";
import { getAdminPrices, getAdminRetails, requireAdmin } from "@/lib/admin.server";

export const metadata: Metadata = { title: "Precios · Panel admin · Changuito" };

const FILTERS = [
  { value: "manual", label: "Carga manual" },
  { value: "suggestion", label: "Sugerencia aceptada" },
  { value: "import", label: "Importación" },
];

export default function AdminPricesPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  return (
    <Suspense fallback={<SectionSkeleton title="Gestión de precios" />}>
      <Prices searchParams={searchParams} />
    </Suspense>
  );
}

async function Prices({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  await requireAdmin();
  const params = readListParams(await searchParams);
  const [prices, retails] = await Promise.all([getAdminPrices(), getAdminRetails()]);

  const view = paginate(
    prices.filter(
      (p) =>
        (!params.f || priceSourceGroup(p.source) === params.f) &&
        matchesQuery(params.q, p.productName, p.retailName),
    ),
    params.page,
  );

  const retailOptions = retails.map((r) => ({
    id: r.id,
    label: [r.chain && r.chain !== r.name ? `${r.chain} · ${r.name}` : r.name, r.zone].filter(Boolean).join(" · "),
  }));

  return (
    <>
      <AdminHeader title="Gestión de precios" action={<PriceFormDialog retails={retailOptions} />} />
      <Panel>
        <Toolbar placeholder="Buscar producto o comercio…" filterLabel="Fuente del precio" filters={FILTERS} />
        <DataTable
          caption="Precios cargados, del más reciente al más antiguo"
          heads={["Producto", "Supermercado · sucursal", "Valor", "Cantidad", "Fuente", "Actualizado", "Acciones"]}
          empty={view.items.length === 0 ? <EmptyRows /> : undefined}
        >
          {view.items.map((p) => (
            <tr key={p.id} className={rowClass}>
              <th scope="row" className={`${cellClass} font-semibold`}>{p.productName}</th>
              <td className={cellClass}>{p.retailName}</td>
              <td className={`${cellClass} font-semibold`}>{formatMoney(p.value)}</td>
              <td className={`${cellClass} text-[13px] text-texto-suave dark:text-noche-suave`}>{p.quantity}</td>
              <td className={cellClass}><Pill>{priceSourceLabel(p.source)}</Pill></td>
              <td className={`${cellClass} text-[13px] text-texto-suave dark:text-noche-suave`}>{formatWhen(p.updatedAt)}</td>
              <td className={cellClass}>
                <div className="flex flex-wrap gap-1.5">
                  <PriceFormDialog price={p} retails={retailOptions} />
                  <ConfirmButton
                    title="¿Eliminar este precio?"
                    description={`Se da de baja el precio de «${p.productName}» en ${p.retailName} (borrado lógico).`}
                    action={deletePriceAction.bind(null, p.id)}
                  />
                </div>
              </td>
            </tr>
          ))}
        </DataTable>
        <Pagination page={view.page} totalPages={view.totalPages} total={view.total} basePath="/admin/precios" params={params} />
      </Panel>
    </>
  );
}
