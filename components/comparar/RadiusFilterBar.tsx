"use client";

import { LocateIcon, MapPinIcon } from "@/components/ui/Icons";
import { RADIUS_OPTIONS } from "@/lib/comparacion";

export function RadiusFilterBar({
  radiusKm,
  onRadiusChange,
  usingUserLocation,
  requestingLocation,
  locationMessage,
  onRequestLocation,
  shownCount,
  hiddenCount,
}: {
  radiusKm: number | null;
  onRadiusChange: (radius: number | null) => void;
  usingUserLocation: boolean;
  requestingLocation: boolean;
  locationMessage: string | null;
  onRequestLocation: () => void;
  shownCount: number;
  hiddenCount: number;
}) {
  return (
    <div className="appear flex flex-col gap-2.5 rounded-2xl border border-borde bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-texto-suave">
            <MapPinIcon size={15} className="text-verde" /> Radio de búsqueda:
          </span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Radio de distancia">
            {RADIUS_OPTIONS.map((option) => {
              const active = radiusKm === option;
              const label = option === null ? "Toda la provincia" : `${option} km`;
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onRadiusChange(option)}
                  className={`h-9 rounded-full border px-3 text-xs font-semibold transition-colors ${
                    active
                      ? "border-verde bg-verde text-white"
                      : "border-borde bg-white text-texto-suave hover:border-verde hover:text-verde"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onRequestLocation}
          disabled={requestingLocation}
          className={`flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors disabled:cursor-wait disabled:opacity-70 ${
            usingUserLocation
              ? "border-verde/30 bg-verde/10 text-verde"
              : "border-borde bg-white text-texto-suave hover:border-verde hover:text-verde"
          }`}
        >
          <LocateIcon size={14} />
          {requestingLocation
            ? "Buscando ubicación…"
            : usingUserLocation
              ? "Actualizar ubicación"
              : "Usar mi ubicación"}
        </button>
      </div>

      <p className="text-xs text-texto-suave">
        {usingUserLocation ? "Distancias calculadas desde tu ubicación actual." : "Distancias calculadas desde el centro de Corrientes."}
        {radiusKm !== null && (
          <>
            {" "}Mostrando <strong className="text-texto">{shownCount}</strong>{" "}
            {shownCount === 1 ? "comercio" : "comercios"} a menos de {radiusKm} km
            {hiddenCount > 0 ? ` (${hiddenCount} más afuera de este radio)` : ""}.
          </>
        )}
      </p>

      {locationMessage && (
        <p role="status" className="rounded-lg bg-mostaza/15 px-3 py-1.5 text-xs text-texto">
          {locationMessage}
        </p>
      )}
    </div>
  );
}
