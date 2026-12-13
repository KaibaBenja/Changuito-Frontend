import { Suspense } from "react";
import type { Metadata } from "next";
import { deleteUserAction, updateUserRoleAction } from "../actions";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { Pagination } from "@/components/admin/Pagination";
import { SectionSkeleton } from "@/components/admin/Skeletons";
import { Toolbar } from "@/components/admin/Toolbar";
import { Badge, cellClass, DataTable, EmptyRows, Panel, rowClass } from "@/components/admin/ui";
import { formatMonthYear, matchesQuery, paginate, readListParams, type RawSearchParams } from "@/lib/admin";
import { getAdminUsers, requireAdmin } from "@/lib/admin.server";

export const metadata: Metadata = { title: "Usuarios · Panel admin · Changuito" };

const FILTERS = [
  { value: "admin", label: "Administrador" },
  { value: "user", label: "Usuario" },
];

export default function AdminUsersPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  return (
    <Suspense fallback={<SectionSkeleton title="Gestión de usuarios" />}>
      <Users searchParams={searchParams} />
    </Suspense>
  );
}

async function Users({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const me = await requireAdmin();
  const params = readListParams(await searchParams);
  const all = await getAdminUsers();

  const view = paginate(
    all.filter(
      (u) =>
        (!params.f || (params.f === "admin") === u.isAdmin) &&
        matchesQuery(params.q, `${u.name} ${u.lastName}`, u.email),
    ),
    params.page,
  );

  return (
    <>
      <AdminHeader title="Gestión de usuarios" />
      <Panel>
        <Toolbar placeholder="Buscar por nombre o correo…" filterLabel="Rol" filters={FILTERS} />
        <DataTable
          caption="Usuarios registrados"
          heads={["Nombre", "Correo", "Rol", "Alta", "Listas", "Acciones"]}
          empty={view.items.length === 0 ? <EmptyRows /> : undefined}
        >
          {view.items.map((u) => {
            const isMe = u.id === me.id;
            const fullName = `${u.name} ${u.lastName}`;
            return (
            <tr key={u.id} className={rowClass}>
              <th scope="row" className={`${cellClass} font-semibold`}>{fullName}</th>
              <td className={`${cellClass} text-[13px] text-texto-suave dark:text-noche-suave`}>{u.email}</td>
              <td className={cellClass}>
                <Badge tone={u.isAdmin ? "green" : "sand"}>{u.isAdmin ? "Administrador" : "Usuario"}</Badge>
              </td>
              <td className={`${cellClass} text-[13px] text-texto-suave dark:text-noche-suave`}>{formatMonthYear(u.createdAt)}</td>
              <td className={cellClass}>{u.listsCount}</td>
              <td className={cellClass}>
                <div className="flex flex-wrap items-center gap-2">
                  <ConfirmButton
                    label={u.isAdmin ? "Quitar admin" : "Hacer admin"}
                    variant={u.isAdmin ? "danger" : "ok"}
                    pendingLabel="Actualizando…"
                    disabled={isMe}
                    title={u.isAdmin ? `¿Quitar el rol de administrador a ${fullName}?` : `¿Hacer administrador a ${fullName}?`}
                    description={
                      u.isAdmin
                        ? `${fullName} (${u.email}) va a perder el acceso al panel de administración.`
                        : `${fullName} (${u.email}) va a tener acceso total al panel: podrá gestionar usuarios, roles y el catálogo.`
                    }
                    confirmLabel={u.isAdmin ? "Sí, quitar admin" : "Sí, hacerlo administrador"}
                    action={updateUserRoleAction.bind(null, u.id, u.isAdmin ? "User" : "Admin")}
                  />
                  {isMe ? (
                    <span className="text-xs text-texto-suave dark:text-noche-suave">Es tu cuenta</span>
                  ) : (
                    <ConfirmButton
                      title="¿Eliminar este usuario?"
                      description={`La cuenta de ${fullName} (${u.email}) se da de baja y deja de poder iniciar sesión. Es un borrado lógico.`}
                      action={deleteUserAction.bind(null, u.id)}
                    />
                  )}
                </div>
              </td>
            </tr>
            );
          })}
        </DataTable>
        <Pagination page={view.page} totalPages={view.totalPages} total={view.total} basePath="/admin/usuarios" params={params} />
      </Panel>
    </>
  );
}
