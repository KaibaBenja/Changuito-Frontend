"use client";

import { useSyncExternalStore } from "react";
import { THEME_KEY } from "@/lib/theme";

function subscribe(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

const isDark = () => document.documentElement.classList.contains("dark");

export function ThemeToggle({ className = "" }: { className?: string }) {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  function toggle() {
    document.documentElement.classList.toggle("dark", !dark);
    try {
      localStorage.setItem(THEME_KEY, dark ? "light" : "dark");
    } catch {
      // Sin almacenamiento: el modo dura hasta recargar
    }
  }

  return (
    <button type="button" onClick={toggle} aria-pressed={dark} aria-label="Modo oscuro" title="Modo oscuro"
      className={`grid size-11 shrink-0 place-items-center rounded-lg hover:bg-white/10 ${className}`}>
      <span aria-hidden="true">{dark ? "☀️" : "🌙"}</span>
    </button>
  );
}
