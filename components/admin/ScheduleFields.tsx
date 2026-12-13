"use client";

import { useId, useState } from "react";
import { useFieldError } from "./FormDialog";
import { inputClass } from "./ui";

/** Día 0 = domingo, igual que el backend. Mostramos la semana empezando el lunes. */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

const DAY_LABELS: Record<number, string> = {
  0: "Domingo",
  1: "Lunes",
  2: "Martes",
  3: "Miércoles",
  4: "Jueves",
  5: "Viernes",
  6: "Sábado",
};

type ScheduleHours = { opening: string; closing: string };

/**
 * Editor de horarios por día. Los días que se dejan vacíos no se tocan, así se
 * preservan los horarios distintos que traen las importaciones de SEPA.
 */
export function ScheduleFields({ initial }: {
  initial: { day: number; opening: string; closing: string }[];
}) {
  const [hours, setHours] = useState<Record<number, ScheduleHours>>(() => {
    const byDay = new Map(initial.map((schedule) => [schedule.day, schedule]));
    return Object.fromEntries(
      WEEK_ORDER.map((day) => [
        day,
        { opening: byDay.get(day)?.opening ?? "", closing: byDay.get(day)?.closing ?? "" },
      ]),
    );
  });

  function update(day: number, field: keyof ScheduleHours, value: string) {
    setHours((prev) => ({ ...prev, [day]: { ...prev[day], [field]: value } }));
  }

  function applyToAll(day: number) {
    const source = hours[day];
    setHours(Object.fromEntries(WEEK_ORDER.map((d) => [d, { ...source }])));
  }

  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0 sm:col-span-2">
      <legend className="text-[13px] font-semibold">Horarios de atención</legend>
      <p className="text-xs text-texto-suave dark:text-noche-suave">
        Se guardan solo los días que modifiques. Los horarios importados de SEPA se conservan.
      </p>
      <div className="mt-1 flex flex-col divide-y divide-borde rounded-[10px] border border-borde px-3 dark:divide-noche-borde dark:border-noche-borde">
        {WEEK_ORDER.map((day) => (
          <ScheduleRow
            key={day}
            day={day}
            label={DAY_LABELS[day]}
            value={hours[day]}
            onChange={update}
            onApplyAll={applyToAll}
          />
        ))}
      </div>
    </fieldset>
  );
}

function ScheduleRow({ day, label, value, onChange, onApplyAll }: {
  day: number;
  label: string;
  value: ScheduleHours;
  onChange: (day: number, field: keyof ScheduleHours, value: string) => void;
  onApplyAll: (day: number) => void;
}) {
  const id = useId();
  const openingError = useFieldError(`schedule-${day}-opening`);
  const closingError = useFieldError(`schedule-${day}-closing`);
  const error = openingError || closingError;

  return (
    <div className="py-2.5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <span className="w-20 shrink-0 text-[13px] font-semibold">{label}</span>
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <label htmlFor={`${id}-opening`} className="sr-only">Apertura del {label.toLowerCase()}</label>
          <input
            id={`${id}-opening`}
            name={`schedule-${day}-opening`}
            type="time"
            value={value.opening}
            onChange={(event) => onChange(day, "opening", event.target.value)}
            aria-invalid={openingError ? true : undefined}
            aria-describedby={openingError ? `${id}-opening-error` : undefined}
            className={`${inputClass} max-w-32`}
          />
          <span className="text-xs text-texto-suave dark:text-noche-suave">a</span>
          <label htmlFor={`${id}-closing`} className="sr-only">Cierre del {label.toLowerCase()}</label>
          <input
            id={`${id}-closing`}
            name={`schedule-${day}-closing`}
            type="time"
            value={value.closing}
            onChange={(event) => onChange(day, "closing", event.target.value)}
            aria-invalid={closingError ? true : undefined}
            aria-describedby={closingError ? `${id}-closing-error` : undefined}
            className={`${inputClass} max-w-32`}
          />
          <button
            type="button"
            onClick={() => onApplyAll(day)}
            aria-label={`Aplicar el horario del ${label.toLowerCase()} a todos los días`}
            className="ml-auto text-xs font-semibold text-verde hover:underline dark:text-menta"
          >
            Aplicar a todos
          </button>
        </div>
      </div>
      {error && (
        <p id={openingError ? `${id}-opening-error` : `${id}-closing-error`} role="alert"
          className="mt-1 text-xs font-medium text-naranja-texto dark:text-naranja-claro">
          {error}
        </p>
      )}
    </div>
  );
}
