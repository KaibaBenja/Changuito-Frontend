"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { deleteRetail, saveRetail } from "@/app/actions/catalogo";
import { AdminHeader, ConfirmDelete, inputClass, RowActions } from "@/components/admin/shared";
import { Field, ModalButtons } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Modal";
import { Toast, useToast } from "@/components/ui/Toast";
import { useNow } from "@/hooks/useNow";
import { retailAddress, type Retail } from "@/lib/comercios";
import { normalizeText, plural } from "@/lib/format";
import { retailSchema, type RetailInput } from "@/lib/schemas";

const SOURCES = ["API", "Web scraping", "Carga manual"];
const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const WEEK = [1, 2, 3, 4, 5, 6, 0];

const toInput = (retail?: Retail): RetailInput => ({
  id: retail?.id,
  name: retail?.name ?? "",
  zone: retail?.zone ?? "",
  dataSource: retail?.dataSource ?? "Carga manual",
  url: retail?.url ?? "",
  streetName: retail?.address.streetName ?? "",
  number: retail ? String(retail.address.retailNumberStreet) : "",
  latitude: retail?.address.latitude ?? "",
  longitude: retail?.address.longitude ?? "",
  hours: DAYS.map((_, day) => {
    const s = retail?.schedules.find((x) => x.day === day);
    return { opening: s?.opening ?? "", closing: s?.closing ?? "" };
  }),
});

export function RetailsAdmin({ retails }: { retails: Retail[] }) {
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("");
  const [editing, setEditing] = useState<RetailInput | null>(null);
  const [toDelete, setToDelete] = useState<Retail | null>(null);
  const [pending, startTransition] = useTransition();
  const [toast, showToast] = useToast();
  const now = useNow();

  const q = normalizeText(query.trim());
  const visible = retails.filter((r) =>
    (!source || r.dataSource === source) && (!q || normalizeText(`${r.name} ${r.zone} ${retailAddress(r)}`).includes(q)));

  function todayHours(retail: Retail) {
    if (!now) return "…";
    const today = retail.schedules.find((s) => s.day === now.getDay());
    return today ? `${today.opening}–${today.closing}` : "Cerrado";
  }

  function confirmDelete() {
    if (!toDelete) return;
    const { id, name } = toDelete;
    startTransition(async () => {
      const result = await deleteRetail(id);
      setToDelete(null);
      showToast(result.ok ? `${name} eliminado` : (result.message ?? "No se pudo eliminar."));
    });
  }

  return (
    <>
      <AdminHeader title="Gestión de supermercados" action="Nuevo supermercado" onAction={() => setEditing(toInput())} />
      <section aria-label="Supermercados" className="appear rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-5">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex-[1_1_220px] sm:max-w-sm">
            <span className="sr-only">Buscar supermercado, zona o dirección</span>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar supermercado o zona…" className={inputClass} />
          </label>
          <label>
            <span className="sr-only">Filtrar por fuente de datos</span>
            <select value={source} onChange={(e) => setSource(e.target.value)} className={inputClass}>
              <option value="">Todas las fuentes</option>
              {SOURCES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <span className="text-sm text-texto-suave dark:text-noche-suave" aria-live="polite">{plural(visible.length, "supermercado", "supermercados")}</span>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs text-texto-suave dark:text-noche-suave">
              <tr className="border-b border-borde dark:border-noche-borde">
                {["Supermercado", "Dirección", "Zona", "Fuente de datos", "Horario hoy", "Acciones"].map((h) => (
                  <th key={h} scope="col" className="px-2 py-2 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-borde dark:divide-noche-borde">
              {visible.map((r) => (
                <tr key={r.id}>
                  <th scope="row" className="px-2 py-3 font-bold">{r.name}</th>
                  <td className="px-2 py-3">{retailAddress(r)}</td>
                  <td className="px-2 py-3">{r.zone}</td>
                  <td className="px-2 py-3 text-texto-suave dark:text-noche-suave">{r.dataSource ?? "—"}</td>
                  <td className="px-2 py-3 tabular-nums text-texto-suave dark:text-noche-suave">{todayHours(r)}</td>
                  <td className="px-2 py-3">
                    <RowActions name={r.name} onEdit={() => setEditing(toInput(r))} onDelete={() => setToDelete(r)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {visible.length === 0 && <p className="py-10 text-center text-sm text-texto-suave dark:text-noche-suave">No hay supermercados para mostrar.</p>}
      </section>

      <Modal open={editing !== null} onClose={() => setEditing(null)} labelledBy="comercio-titulo">
        {editing && (
          <RetailForm key={editing.id ?? "nuevo"} initial={editing} onCancel={() => setEditing(null)}
            onSaved={(message) => { setEditing(null); showToast(message); }} />
        )}
      </Modal>
      <ConfirmDelete name={toDelete?.name ?? null} pending={pending} onCancel={() => setToDelete(null)} onConfirm={confirmDelete} />
      <Toast message={toast} />
    </>
  );
}

type TextField = Exclude<keyof RetailInput, "id" | "hours">;

function RetailForm({ initial, onCancel, onSaved }: {
  initial: RetailInput;
  onCancel: () => void;
  onSaved: (name: string) => void;
}) {
  const { register, handleSubmit, setError, formState: { errors } } =
    useForm<RetailInput>({ resolver: zodResolver(retailSchema), defaultValues: initial });
  const [pending, startTransition] = useTransition();

  const submit = handleSubmit((values) => {
    startTransition(async () => {
      const result = await saveRetail(values);
      if (result.ok) return onSaved(result.message ?? `${values.name} guardado`);
      for (const [name, message] of Object.entries(result.errors ?? {})) setError(name as keyof RetailInput, { message });
      if (result.message) setError("root", { message: result.message });
    });
  });

  const bind = (field: TextField) => ({
    id: `comercio-${field}`,
    ...register(field),
    "aria-invalid": !!errors[field] || undefined,
    "aria-describedby": errors[field] ? `comercio-${field}-error` : undefined,
    className: inputClass,
  });
  const hoursError = errors.hours?.message ?? errors.hours?.root?.message;

  const field = (name: TextField, label: string, placeholder?: string) => (
    <Field id={`comercio-${name}`} label={label} error={errors[name]?.message}>
      <input {...bind(name)} placeholder={placeholder} />
    </Field>
  );

  return (
    <form onSubmit={submit} noValidate className="flex max-h-[70vh] flex-col gap-3 overflow-y-auto px-0.5">
      <h2 id="comercio-titulo" className="font-titulo text-xl font-extrabold">{initial.id ? "Editar supermercado" : "Nuevo supermercado"}</h2>
      {field("name", "Nombre")}
      {field("zone", "Zona")}
      <Field id="comercio-dataSource" label="Fuente de datos">
        <select {...bind("dataSource")}>
          {SOURCES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </Field>
      {field("url", "Sitio web (opcional)", "https://")}
      {field("streetName", "Calle")}
      {field("number", "Altura")}
      {field("latitude", "Latitud", "-27.4692")}
      {field("longitude", "Longitud", "-58.8306")}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-[13px] font-semibold">Horarios (vacío = cerrado)</legend>
        {WEEK.map((day) => (
          <div key={day} className="flex items-center gap-2 text-sm">
            <span className="w-20 shrink-0">{DAYS[day]}</span>
            <input type="time" aria-label={`${DAYS[day]}: apertura`} {...register(`hours.${day}.opening`)}
              className={inputClass} />
            <input type="time" aria-label={`${DAYS[day]}: cierre`} {...register(`hours.${day}.closing`)}
              className={inputClass} />
          </div>
        ))}
        {hoursError && <span role="alert" className="text-xs font-medium text-naranja-texto dark:text-naranja-claro">{hoursError}</span>}
      </fieldset>
      {errors.root && <p role="alert" className="text-sm font-medium text-naranja-texto dark:text-naranja-claro">{errors.root.message}</p>}
      <ModalButtons onCancel={onCancel} submitLabel="Guardar" pending={pending} />
    </form>
  );
}
