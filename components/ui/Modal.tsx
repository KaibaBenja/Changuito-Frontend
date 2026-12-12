"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const CLOSE_MS = 180;

/**
 * Modal accesible con <dialog>: atrapa el foco, cierra con Escape
 * y tiene animación de entrada y salida.
 */
export function Modal({
  open,
  onClose,
  labelledBy,
  role = "dialog",
  size = "md",
  children,
}: {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  role?: "dialog" | "alertdialog";
  /** "lg" para formularios con muchos campos (panel de administración). */
  size?: "md" | "lg";
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setClosing(false);
      dialog.showModal();
    } else if (!open && dialog.open) {
      setClosing(true);
      const timer = setTimeout(() => {
        dialog.close();
        setClosing(false);
      }, CLOSE_MS);
      return () => clearTimeout(timer);
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      role={role}
      aria-labelledby={labelledBy}
      data-closing={closing || undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose(); // clic en el fondo
      }}
      className={`modal m-auto w-[calc(100%-2rem)] ${size === "lg" ? "max-w-xl" : "max-w-md"} rounded-[18px] bg-white dark:bg-superficie p-0 text-texto dark:text-noche-texto shadow-2xl`}
    >
      <div className="flex flex-col gap-4 p-7">{children}</div>
    </dialog>
  );
}
