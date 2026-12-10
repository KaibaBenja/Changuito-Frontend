"use client";

import { useState } from "react";
import { StarIcon } from "./Icons";

/** Estrellas de solo lectura (redondea a la media estrella más cercana hacia abajo). */
export function Stars({ value, size = 14, className = "" }: { value: number; size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} role="img"
      aria-label={`${value.toFixed(1).replace(".", ",")} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((star) => <StarIcon key={star} size={size} filled={value >= star - 0.25} />)}
    </span>
  );
}

/** Selector de puntuación de 1 a 5. */
export function StarPicker({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const [hover, setHover] = useState(0);
  const active = hover || value;
  return (
    <div className="flex flex-wrap items-center gap-1" role="radiogroup" aria-label="Puntuación">
      {[1, 2, 3, 4, 5].map((star) => (
        <button key={star} type="button" role="radio" aria-checked={value === star}
          aria-label={`${star} ${star === 1 ? "estrella" : "estrellas"}`}
          onMouseEnter={() => setHover(star)} onMouseLeave={() => setHover(0)} onClick={() => onChange(star)}
          className="grid size-10 place-items-center rounded-lg transition-transform hover:scale-110 active:scale-95">
          <StarIcon size={28} filled={star <= active} />
        </button>
      ))}
      <span className="ml-1 text-sm text-texto-suave dark:text-noche-suave">{active ? `${active} de 5` : "Elegí una puntuación"}</span>
    </div>
  );
}
