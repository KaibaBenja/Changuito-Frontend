import { Suspense } from "react";
import type { Metadata } from "next";
import { deleteCategoryAction } from "../actions";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { CategoryFormDialog } from "@/components/admin/forms";
import { Pagination } from "@/components/admin/Pagination";
import { SectionSkeleton } from "@/components/admin/Skeletons";
import { Toolbar } from "@/components/admin/Toolbar";
import { cellClass, DataTable, EmptyRows, Panel, rowClass } from "@/components/admin/ui";
import { matchesQuery, paginate, readListParams, type RawSearchParams } from "@/lib/admin";
import { getAdminCategories, requireAdmin } from "@/lib/admin.server";

export const metadata: Metadata = { title: "Categorías · Panel admin · Changuito" };

export default function AdminCategoriesPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  return (
    <Suspense fallback={<SectionSkeleton title="Categorías de productos" />}>
      <Categories searchParams={searchParams} />
    </Suspense>
  );
}

async function Categories({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  await requireAdmin();
  const params = readListParams(await searchParams);
  const all = await getAdminCategories();
  const view = paginate(all.filter((c) => matchesQuery(params.q, c.name, c.description)), params.page);

  return (
    <>
      <AdminHeader title="Categorías de productos" action={<CategoryFormDialog />} />
      <Panel>
        <Toolbar placeholder="Buscar categoría…" />
        <DataTable
          caption="Categorías de productos"
          heads={["Categoría", "Descripción", "Productos", "Acciones"]}
          empty={view.items.length === 0 ? <EmptyRows /> : undefined}
        >
          {view.items.map((c) => (
            <tr key={c.id} className={rowClass}>
              <th scope="row" className={`${cellClass} font-semibold`}>{c.name}</th>
              <td className={`${cellClass} text-[13px] text-texto-suave dark:text-noche-suave`}>{c.description || "—"}</td>
              <td className={cellClass}>{new Intl.NumberFormat("es-AR").format(c.productsCount)}</td>
              <td className={cellClass}>
                <div className="flex flex-wrap gap-1.5">
                  <CategoryFormDialog category={c} />
                  <ConfirmButton
                    title="¿Eliminar esta categoría?"
                    description={
                      c.productsCount > 0
                        ? `«${c.name}» tiene ${c.productsCount} productos: el sistema no deja eliminarla hasta que se muevan a otra categoría.`
                        : `«${c.name}» se da de baja (borrado lógico).`
                    }
                    action={deleteCategoryAction.bind(null, c.id)}
                  />
                </div>
              </td>
            </tr>
          ))}
        </DataTable>
        <Pagination page={view.page} totalPages={view.totalPages} total={view.total} basePath="/admin/categorias" params={params} />
      </Panel>
    </>
  );
}
