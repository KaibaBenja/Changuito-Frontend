import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

export const metadata: Metadata = { title: "Administración · Changuito" };

// El acceso solo para Admin se controla en proxy.ts
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <Suspense fallback={<div aria-hidden="true" className="bg-texto dark:bg-sombra md:w-60" />}>
        <AdminSidebar />
      </Suspense>
      <main className="flex min-w-0 flex-1 flex-col gap-5 px-5 pb-12 pt-7 sm:px-8">{children}</main>
    </div>
  );
}
