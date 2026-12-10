"use client";

import { Modal } from "@/components/ui/Modal";

export const inputClass =
  "h-11 w-full rounded-xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-3.5 outline-verde focus:outline-2 aria-invalid:border-naranja dark:aria-invalid:border-naranja";

export function RowActions({ name, onEdit, onDelete }: { name: string; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex gap-2">
      <button type="button" onClick={onEdit} aria-label={`Editar ${name}`}
        className="h-9 rounded-[10px] border border-borde dark:border-noche-borde px-3 text-xs font-bold text-verde dark:text-menta hover:bg-crema dark:hover:bg-elevado">Editar</button>
      <button type="button" onClick={onDelete} aria-label={`Eliminar ${name}`}
        className="h-9 rounded-[10px] border border-naranja-texto px-3 text-xs font-bold text-naranja-texto dark:text-naranja-claro hover:bg-naranja/10">Eliminar</button>
    </div>
  );
}

export function ConfirmDelete({ name, pending, onCancel, onConfirm }: {
  name: string | null;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal open={name !== null} onClose={onCancel} labelledBy="baja-titulo" role="alertdialog">
      <h2 id="baja-titulo" className="font-titulo text-xl font-extrabold">¿Eliminar «{name}»?</h2>
      <p className="text-sm text-texto-suave dark:text-noche-suave">Dejará de verse en la app, junto con sus precios.</p>
      <div className="flex flex-wrap justify-end gap-2.5">
        <button type="button" onClick={onCancel}
          className="h-11.5 rounded-[10px] border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-4.5 text-sm font-semibold hover:bg-crema dark:hover:bg-elevado">Cancelar</button>
        <button type="button" onClick={onConfirm} disabled={pending}
          className="h-11.5 rounded-[10px] bg-naranja-texto px-4.5 text-sm font-bold text-white hover:brightness-90 disabled:opacity-70">Eliminar</button>
      </div>
    </Modal>
  );
}

export function AdminHeader({ title, action, onAction }: { title: string; action: string; onAction: () => void }) {
  return (
    <div className="appear flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-texto-suave dark:text-noche-suave">Panel de administración</p>
        <h1 className="font-titulo text-[32px] font-extrabold leading-tight">{title}</h1>
      </div>
      <button type="button" onClick={onAction}
        className="btn-pop h-11.5 rounded-xl bg-verde px-4.5 text-sm font-bold text-white hover:bg-verde-oscuro">+ {action}</button>
    </div>
  );
}
