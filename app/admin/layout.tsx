import { Suspense } from "react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminMobileBar } from "@/components/admin/AdminMobileBar";
import { AdminMobileHeader, AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminToastProvider } from "@/components/admin/AdminToast";
import { getPendingReportsCount, requireAdmin } from "@/lib/admin.server";

export const metadata: Metadata = { title: "Panel de administración · Changuito" };

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div role="status" aria-label="Cargando el panel" className="flex-1 bg-[#F7F3EE] dark:bg-noche" />}>
      <AdminFrame>{children}</AdminFrame>
    </Suspense>
  );
}

async function AdminFrame({ children }: { children: ReactNode }) {
  await requireAdmin(); // solo administradores; si no, vuelve al inicio (o al login si no hay sesión)
  const pendingReports = await getPendingReportsCount();

  return (
    <AdminToastProvider>
      <div className="flex flex-1 flex-col bg-[#F7F3EE] dark:bg-noche md:flex-row">
        <AdminMobileHeader />
        <AdminSidebar pendingReports={pendingReports} />
        <main className="flex min-w-0 flex-1 flex-col gap-5 px-4 py-6 sm:px-7 sm:pb-10">{children}</main>
      </div>
      {/* En mobile las secciones van en una barra fija abajo, igual que en la app */}
      <AdminMobileBar pendingReports={pendingReports} />
    </AdminToastProvider>
  );
}
