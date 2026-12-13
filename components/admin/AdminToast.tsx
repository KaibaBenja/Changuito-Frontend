"use client";

import { createContext, useContext, type ReactNode } from "react";
import { Toast, useToast } from "@/components/ui/Toast";

const ToastContext = createContext<(message: string) => void>(() => {});

/** Aviso inferior compartido por todo el panel (sobrevive aunque la fila que lo disparó desaparezca). */
export function AdminToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useToast(4200);
  return (
    <ToastContext value={setMessage}>
      {children}
      <Toast message={message} />
    </ToastContext>
  );
}

export function useAdminToast() {
  return useContext(ToastContext);
}
