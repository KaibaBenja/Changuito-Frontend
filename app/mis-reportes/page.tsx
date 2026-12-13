import { Suspense } from "react";
import type { Metadata } from "next";
import { unstable_rethrow } from "next/navigation";
import { ApiError } from "@/lib/api";
import { formatDateTime, formatPrice } from "@/lib/format";
import { REPORT_STATUS_LABEL, type ReportStatus, type UserReport } from "@/lib/reportes";
import { getMyReports } from "@/lib/reportes.server";
import { getCurrentUser } from "@/lib/user";

export const metadata: Metadata = { title: "Mis reportes · Changuito" };

const badgeClass: Record<ReportStatus, string> = {
  Pending: "bg-mostaza/40 text-[#3A2A08] dark:text-mostaza",
  Aprove: "bg-verde/10 text-verde dark:bg-menta/10 dark:text-menta",
  Rejected: "bg-naranja/15 text-naranja-texto dark:text-naranja-claro",
};

export default function MisReportesPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-titulo text-3xl font-extrabold">Mis reportes</h1>
      <p className="mt-1 text-texto-suave dark:text-noche-suave">
        Los precios que reportaste y la respuesta del equipo de Changuito.
      </p>

      <Suspense fallback={<ReportsSkeleton />}>
        <ReportsDetails />
      </Suspense>
    </main>
  );
}

async function ReportsDetails() {
  let reports: UserReport[];
  try {
    const user = await getCurrentUser();
    reports = await getMyReports(user.id);
  } catch (error) {
    unstable_rethrow(error); // deja pasar el redirect a /login o /salir
    const message = error instanceof ApiError ? error.message : "Ocurrió un error inesperado.";
    return (
      <section className="mt-8 rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-6">
        <p role="alert" className="font-semibold text-naranja-texto dark:text-naranja-claro">No pudimos cargar tus reportes.</p>
        <p className="mt-1 text-sm text-texto-suave dark:text-noche-suave">{message}</p>
      </section>
    );
  }

  if (reports.length === 0) {
    return (
      <section className="mt-8 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#C9B79F] dark:border-noche-borde bg-white dark:bg-superficie px-6 py-12 text-center">
        <p className="text-[17px] font-bold">Todavía no reportaste ningún precio</p>
        <p className="max-w-md text-sm text-texto-suave dark:text-noche-suave">
          Si ves un precio desactualizado en el comparador, tocá la bandera junto al precio para avisarnos.
        </p>
      </section>
    );
  }

  return (
    <ul className="mt-8 flex flex-col gap-4">
      {reports.map((report) => (
        <li key={report.id}>
          <article className="rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-5">
            <header className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="truncate font-titulo text-[17px] font-extrabold">{report.productName}</h2>
                <p className="truncate text-[13px] text-texto-suave dark:text-noche-suave">{report.retailName}</p>
              </div>
              <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${badgeClass[report.status]}`}>
                {REPORT_STATUS_LABEL[report.status]}
              </span>
            </header>

            <dl className="mt-3 grid gap-2 border-t border-borde/70 dark:border-noche-borde/70 pt-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-[11px] uppercase tracking-wide text-texto-suave dark:text-noche-suave">Precio actual</dt>
                <dd className="font-semibold tabular-nums">
                  {report.currentValue === null ? "Sin precio" : formatPrice(report.currentValue)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-wide text-texto-suave dark:text-noche-suave">Precio sugerido</dt>
                <dd className="font-semibold tabular-nums text-verde dark:text-menta">{formatPrice(report.newValue)}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-wide text-texto-suave dark:text-noche-suave">Enviado</dt>
                <dd className="font-medium">{formatDateTime(report.createdAt)}</dd>
              </div>
            </dl>

            {report.description && (
              <p className="mt-3 rounded-xl bg-crema/60 dark:bg-elevado/60 px-3 py-2 text-[13px] text-texto-suave dark:text-noche-suave">
                <span className="font-semibold">Tu comentario:</span> {report.description}
              </p>
            )}

            {report.status !== "Pending" && (
              <div className="mt-3 rounded-xl border border-borde dark:border-noche-borde px-3 py-2 text-[13px]">
                <p className="font-semibold">
                  Respuesta del admin
                  {report.resolvedAt ? <span className="font-normal text-texto-suave dark:text-noche-suave"> · {formatDateTime(report.resolvedAt)}</span> : null}
                </p>
                <p className="mt-0.5 text-texto-suave dark:text-noche-suave">
                  {report.resolutionNote || "Sin comentario adicional."}
                </p>
              </div>
            )}
          </article>
        </li>
      ))}
    </ul>
  );
}

function ReportsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando tus reportes" className="mt-8 flex animate-pulse flex-col gap-4">
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-5">
          <span className="block h-5 w-56 rounded bg-crema dark:bg-elevado" />
          <span className="mt-2 block h-4 w-36 rounded bg-crema dark:bg-elevado" />
          <span className="mt-4 block h-12 rounded-xl bg-crema dark:bg-elevado" />
        </div>
      ))}
    </div>
  );
}
