import { Suspense } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { KpiSkeleton } from "@/components/admin/Skeletons";
import { getDashboardData, requireAdmin, type ActivityItem } from "@/lib/admin.server";

const dot: Record<ActivityItem["tone"], string> = {
  info: "bg-mostaza",
  ok: "bg-verde",
  error: "bg-naranja-texto",
};

export default function AdminDashboardPage() {
  return (
    <>
      <AdminHeader title="Dashboard general" />
      <Suspense fallback={<KpiSkeleton />}>
        <Dashboard />
      </Suspense>
    </>
  );
}

async function Dashboard() {
  await requireAdmin();
  const data = await getDashboardData();
  const number = new Intl.NumberFormat("es-AR");

  const kpis = [
    { label: "Usuarios registrados", value: number.format(data.users.total), hint: `+${data.users.thisWeek} esta semana`, color: "text-texto dark:text-noche-texto" },
    { label: "Productos", value: number.format(data.products.total), hint: `en ${data.products.categories} categorías`, color: "text-texto dark:text-noche-texto" },
    { label: "Supermercados · sucursales", value: `${data.retails.chains} · ${data.retails.branches}`, hint: data.retails.hint, color: "text-verde dark:text-menta" },
    { label: "Reportes pendientes", value: String(data.pendingReports), hint: "Revisar en Reportes", color: "text-naranja-texto dark:text-naranja-claro" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3.5">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="flex flex-col gap-1 rounded-[14px] border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-4">
            <dt className="text-[13px] text-texto-suave dark:text-noche-suave">{kpi.label}</dt>
            <dd className={`font-titulo text-3xl font-extrabold ${kpi.color}`}>{kpi.value}</dd>
            <dd className="text-xs text-texto-suave dark:text-noche-suave">{kpi.hint}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="actividad" className="rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-4 sm:p-5">
        <h2 id="actividad" className="mb-2 font-titulo text-[17px] font-extrabold">Actividad reciente</h2>
        {data.activity.length === 0 ? (
          <p className="py-6 text-center text-sm text-texto-suave dark:text-noche-suave">Todavía no hay actividad para mostrar.</p>
        ) : (
          <ul>
            {data.activity.map((item) => (
              <li key={item.id} className="flex items-center gap-3 border-t border-[#EEE5DA] dark:border-noche-borde/60 py-2.5 text-sm first:border-t-0">
                <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${dot[item.tone]}`} />
                <span className="flex-1">{item.text}</span>
                <span className="whitespace-nowrap text-xs text-texto-suave dark:text-noche-suave">{item.time}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
