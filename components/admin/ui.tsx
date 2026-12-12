import type { ReactNode } from "react";

// Estilos compartidos del panel (misma paleta que el resto de Changuito)
export const btnPrimary =
  "inline-flex h-11 items-center justify-center rounded-[10px] bg-verde px-4 text-sm font-bold text-white transition-colors hover:bg-verde-oscuro disabled:cursor-wait disabled:opacity-70";
export const btnSecondary =
  "inline-flex h-11 items-center justify-center rounded-[10px] border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-4 text-sm font-semibold hover:bg-crema dark:hover:bg-elevado";
export const btnRowEdit =
  "inline-flex h-9 items-center rounded-lg border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-3 text-[13px] font-semibold text-verde dark:text-menta hover:bg-crema dark:hover:bg-elevado";
export const btnRowOk =
  "inline-flex h-9 items-center rounded-lg bg-verde px-3 text-[13px] font-semibold text-white hover:bg-verde-oscuro disabled:cursor-wait disabled:opacity-70";
export const btnRowDanger =
  "inline-flex h-9 items-center rounded-lg border-[1.5px] border-naranja-texto bg-white dark:bg-superficie px-3 text-[13px] font-semibold text-naranja-texto dark:text-naranja-claro hover:bg-naranja-texto/10 disabled:cursor-wait disabled:opacity-70";
export const inputClass =
  "h-11 w-full rounded-[10px] border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-3 text-sm text-texto dark:text-noche-texto placeholder:text-texto-suave/70 dark:placeholder:text-noche-suave/70 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-verde dark:focus-visible:outline-menta aria-[invalid=true]:border-naranja-texto";

type Tone = "green" | "mustard" | "sand" | "red";
const tones: Record<Tone, string> = {
  green: "bg-verde text-white",
  mustard: "bg-mostaza text-[#3A2A08]",
  sand: "bg-crema dark:bg-elevado text-texto dark:text-noche-texto",
  red: "bg-[#F3DCD1] dark:bg-[#4A2616] text-[#7A3212] dark:text-naranja-claro",
};

/** Etiqueta de color (estado, rol, valor sugerido). */
export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-md px-2 py-[3px] text-xs font-bold ${tones[tone]}`}>
      {children}
    </span>
  );
}

/** Etiqueta con borde (fuente de datos / origen del precio). */
export function Pill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block whitespace-nowrap rounded-full border border-borde dark:border-noche-borde px-2 py-0.5 text-[11px] font-semibold text-texto-suave dark:text-noche-suave">
      {children}
    </span>
  );
}

/** Tarjeta blanca que envuelve la barra de herramientas y la tabla. */
export function Panel({ children }: { children: ReactNode }) {
  return <section className="flex flex-col gap-4 rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-4 sm:p-5">{children}</section>;
}

/** Tabla accesible con scroll horizontal en pantallas chicas. */
export function DataTable({ caption, heads, children, empty }: {
  caption: string;
  heads: string[];
  children: ReactNode;
  /** Se muestra cuando no hay filas. */
  empty?: ReactNode;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-borde dark:border-noche-borde text-xs font-semibold text-texto-suave dark:text-noche-suave">
            {heads.map((h) => (
              <th key={h} scope="col" className="px-2 pb-2.5 font-semibold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
      {empty}
    </div>
  );
}

export const rowClass = "border-b border-[#EEE5DA] dark:border-noche-borde/60 align-middle hover:bg-[#FBF8F3] dark:hover:bg-elevado/50";
export const cellClass = "px-2 py-3";

export function EmptyRows({ message = "No hay registros con ese filtro." }: { message?: string }) {
  return <p className="px-2 py-8 text-center text-sm text-texto-suave dark:text-noche-suave">{message}</p>;
}
