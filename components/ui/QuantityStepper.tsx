"use client";

import { MinusIcon, PlusIcon } from "./Icons";

/** Control − 2 + para la cantidad de un producto. */
export function QuantityStepper({ value, onChange, label, min = 1, max = 99 }: {
  value: number;
  onChange: (value: number) => void;
  /** Para lectores de pantalla, por ejemplo "cantidad de Leche entera". */
  label: string;
  min?: number;
  max?: number;
}) {
  return (
    <div role="group" aria-label={label} className="flex h-10 items-center rounded-full border border-borde dark:border-noche-borde bg-white dark:bg-superficie">
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Restar uno"
        className="grid size-10 place-items-center rounded-full text-verde dark:text-menta hover:bg-crema dark:hover:bg-elevado disabled:text-borde dark:disabled:text-noche-borde disabled:hover:bg-transparent">
        <MinusIcon size={16} />
      </button>
      <span aria-live="polite" className="w-7 text-center text-sm font-bold tabular-nums">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Sumar uno"
        className="grid size-10 place-items-center rounded-full text-verde dark:text-menta hover:bg-crema dark:hover:bg-elevado disabled:text-borde dark:disabled:text-noche-borde disabled:hover:bg-transparent">
        <PlusIcon size={16} />
      </button>
    </div>
  );
}
