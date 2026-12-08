"use client";

import { useCallback, useState } from "react";

export type Coords = { lat: number; lng: number };
type Status = "idle" | "requesting" | "granted" | "denied" | "unavailable";

/** Pide la ubicación solo cuando el usuario toca el botón (request). */
export function useGeolocation() {
  const [status, setStatus] = useState<Status>("idle");
  const [coords, setCoords] = useState<Coords | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const request = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setStatus("unavailable");
      setMessage("Tu navegador no permite compartir la ubicación.");
      return;
    }
    setStatus("requesting");
    setMessage(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({ lat: position.coords.latitude, lng: position.coords.longitude });
        setStatus("granted");
      },
      (error) => {
        const denied = error.code === error.PERMISSION_DENIED;
        setStatus(denied ? "denied" : "unavailable");
        setMessage(denied
          ? "No compartiste tu ubicación. Podés habilitarla desde el navegador cuando quieras."
          : "No pudimos obtener tu ubicación. Mostramos el centro de Corrientes.");
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 },
    );
  }, []);

  return { status, coords, message, request };
}
