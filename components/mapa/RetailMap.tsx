"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Coords } from "@/hooks/useGeolocation";
import { CORRIENTES_CENTER, hasValidCoords, retailAddress, retailCoords, type Retail } from "@/lib/comercios";
import { formatDistance } from "@/lib/format";

// Mapa con Leaflet + OpenStreetMap. Se importa con next/dynamic (ssr: false) desde MapView.

const STORE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9 5.5 4h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6"/></svg>';

const storeIcon = (active: boolean) => L.divIcon({
  className: "",
  html: `<div class="store-marker${active ? " store-marker--active" : ""}">${STORE_SVG}</div>`,
  iconSize: [34, 34],
  iconAnchor: [17, 34],
  popupAnchor: [0, -30],
});

const userIcon = L.divIcon({ className: "", html: '<div class="user-marker"></div>', iconSize: [20, 20], iconAnchor: [10, 10] });

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

export default function RetailMap({ retails, distances, selectedId, onSelect, user }: {
  retails: Retail[];
  distances: Record<string, number>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  user: Coords | null;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef(new Map<string, L.Marker>());
  const userMarkerRef = useRef<L.Marker | null>(null);
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Crear el mapa una sola vez
  useEffect(() => {
    if (!containerRef.current) return;
    const map = L.map(containerRef.current, { zoomControl: false, scrollWheelZoom: true })
      .setView([CORRIENTES_CENTER.lat, CORRIENTES_CENTER.lng], 13);
    L.control.zoom({ position: "topright", zoomInTitle: "Acercar", zoomOutTitle: "Alejar" }).addTo(map);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);
    mapRef.current = map;
    const markers = markersRef.current;
    return () => {
      map.remove();
      mapRef.current = null;
      markers.clear();
      userMarkerRef.current = null;
    };
  }, []);

  // Marcadores de los comercios
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const markers = markersRef.current;
    markers.forEach((m) => m.remove());
    markers.clear();
    for (const retail of retails) {
      if (!hasValidCoords(retail)) continue;
      const key = retail.markerKey ?? retail.id;
      const { lat, lng } = retailCoords(retail);
      const marker = L.marker([lat, lng], { icon: storeIcon(false), title: retail.name, keyboard: true })
        .bindPopup(
          `<strong>${escapeHtml(retail.name)}</strong><br>${escapeHtml(retailAddress(retail))}<br>` +
          `<span style="color:#085A2E">${formatDistance(distances[key] ?? 0)} ${user ? "de tu ubicación" : "del centro"}</span>`,
        )
        .on("click", () => onSelectRef.current(key))
        .addTo(map);
      markers.set(key, marker);
    }
  }, [retails, distances, user]);

  // Resaltar y centrar el comercio elegido
  useEffect(() => {
    markersRef.current.forEach((marker, id) => {
      marker.setIcon(storeIcon(id === selectedId));
      marker.setZIndexOffset(id === selectedId ? 400 : 0);
    });
    const retail = retails.find((r) => (r.markerKey ?? r.id) === selectedId);
    if (retail && hasValidCoords(retail) && mapRef.current) {
      const { lat, lng } = retailCoords(retail);
      mapRef.current.flyTo([lat, lng], 15, { duration: 0.8 });
    }
  }, [selectedId, retails, distances]);

  // Ubicación del usuario
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !user) return;
    userMarkerRef.current?.remove();
    userMarkerRef.current = L.marker([user.lat, user.lng], { icon: userIcon, zIndexOffset: 500, title: "Tu ubicación" })
      .bindPopup("Tu ubicación")
      .addTo(map);
    map.flyTo([user.lat, user.lng], 14, { duration: 0.8 });
  }, [user]);

  return (
    <div className="relative size-full">
      <div ref={containerRef} className="size-full" role="application" aria-label="Mapa de supermercados de Corrientes" />
      <div className="pointer-events-none absolute left-2 top-2 z-[400] flex max-w-[calc(100%-4.5rem)] items-center gap-2 whitespace-nowrap rounded-full sm:left-3 sm:top-3 border border-borde dark:border-noche-borde bg-white/95 dark:bg-superficie/95 px-3 py-1.5 text-[11px] text-texto-suave dark:text-noche-suave shadow-sm">
        <span className="size-2.5 rounded-full bg-naranja" /> {user ? "Tu ubicación" : "Centro"}
        <span className="ml-1 size-2.5 rounded-[3px] bg-verde" /> Supermercados
      </div>
    </div>
  );
}
