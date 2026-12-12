"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, useActionState, type ReactNode } from "react";
import { Modal } from "@/components/ui/Modal";
import { initialFormState, type FormState } from "@/lib/admin";
import { useAdminToast } from "./AdminToast";
import { btnPrimary, btnRowEdit, btnSecondary, inputClass } from "./ui";

const FormErrorsContext = createContext<Record<string, string>>({});

type FormAction = (prev: FormState, formData: FormData) => Promise<FormState>;

/**
 * Botón que abre un formulario en un modal. El formulario usa una Server Action con
 * useActionState: muestra "Guardando…" mientras se envía y los errores del backend por campo.
 * Los campos se pasan como `children` (se arman en el servidor con los datos de la fila).
 */
export function FormDialog({ action, title, triggerLabel, triggerClassName = btnRowEdit, submitLabel = "Guardar", hidden, children }: {
  action: FormAction;
  title: string;
  triggerLabel: string;
  triggerClassName?: string;
  submitLabel?: string;
  /** Campos ocultos (por ejemplo el id al editar). */
  hidden?: Record<string, string>;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(0);
  const titleId = useId();

  return (
    <>
      <button type="button" className={triggerClassName} onClick={() => { setOpened((n) => n + 1); setOpen(true); }}>
        {triggerLabel}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} labelledBy={titleId} size="lg">
        {/* key: cada vez que se abre, el formulario arranca limpio con los datos actuales */}
        <DialogForm key={opened} action={action} title={title} titleId={titleId} submitLabel={submitLabel} hidden={hidden} onClose={() => setOpen(false)}>
          {children}
        </DialogForm>
      </Modal>
    </>
  );
}

function DialogForm({ action, title, titleId, submitLabel, hidden, onClose, children }: {
  action: FormAction;
  title: string;
  titleId: string;
  submitLabel: string;
  hidden?: Record<string, string>;
  onClose: () => void;
  children: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const toast = useAdminToast();
  const handled = useRef<FormState | null>(null);

  useEffect(() => {
    if (state.ok && handled.current !== state) {
      handled.current = state;
      if (state.message) toast(state.message);
      onClose();
    }
  }, [state, toast, onClose]);

  return (
    <FormErrorsContext value={state.fieldErrors}>
      <form action={formAction} className="flex flex-col gap-4" noValidate>
        <h2 id={titleId} className="font-titulo text-[21px] font-extrabold">{title}</h2>
        {Object.entries(hidden ?? {}).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{children}</div>

        {state.error && !state.ok && <p role="alert" className="text-sm font-semibold text-naranja-texto dark:text-naranja-claro">{state.error}</p>}

        <div className="flex flex-wrap justify-end gap-2.5">
          <button type="button" onClick={onClose} className={btnSecondary}>Cancelar</button>
          <button type="submit" disabled={pending} className={btnPrimary}>{pending ? "Guardando…" : submitLabel}</button>
        </div>
      </form>
    </FormErrorsContext>
  );
}

// ---------- Campos ----------

function FieldShell({ id, label, hint, span, error, children }: {
  id: string; label: string; hint?: string; span?: boolean; error?: string; children: ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${span ? "sm:col-span-2" : ""}`}>
      <label htmlFor={id} className="text-[13px] font-semibold">{label}</label>
      {children}
      {error
        ? <span id={`${id}-error`} className="text-xs font-medium text-naranja-texto dark:text-naranja-claro">{error}</span>
        : hint && <span id={`${id}-ayuda`} className="text-xs text-texto-suave dark:text-noche-suave">{hint}</span>}
    </div>
  );
}

type CommonProps = { name: string; label: string; hint?: string; span?: boolean; defaultValue?: string | number };

export function TextField({ name, label, hint, span, defaultValue, type = "text", placeholder, inputMode, required }: CommonProps & {
  type?: string; placeholder?: string; inputMode?: "text" | "decimal" | "numeric" | "url"; required?: boolean;
}) {
  const id = useId();
  const error = useContext(FormErrorsContext)[name];
  return (
    <FieldShell id={id} label={label} hint={hint} span={span} error={error}>
      <input
        id={id} name={name} type={type} defaultValue={defaultValue} placeholder={placeholder} inputMode={inputMode}
        required={required} aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-ayuda` : undefined}
        className={inputClass}
      />
    </FieldShell>
  );
}

export function TextAreaField({ name, label, hint, span, defaultValue, placeholder }: CommonProps & { placeholder?: string }) {
  const id = useId();
  const error = useContext(FormErrorsContext)[name];
  return (
    <FieldShell id={id} label={label} hint={hint} span={span} error={error}>
      <textarea
        id={id} name={name} rows={3} defaultValue={defaultValue} placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-ayuda` : undefined}
        className={`${inputClass} h-auto resize-y py-2.5`}
      />
    </FieldShell>
  );
}

export function SelectField({ name, label, hint, span, defaultValue, options, placeholder }: CommonProps & {
  options: { value: string; label: string }[]; placeholder?: string;
}) {
  const id = useId();
  const error = useContext(FormErrorsContext)[name];
  return (
    <FieldShell id={id} label={label} hint={hint} span={span} error={error}>
      <select
        id={id} name={name} defaultValue={defaultValue ?? ""} aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-ayuda` : undefined}
        className={inputClass}
      >
        {placeholder && <option value="" disabled>{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </FieldShell>
  );
}

/** Para mostrar un dato fijo dentro del formulario (por ejemplo, el producto de un precio que se edita). */
export function ReadOnlyField({ label, value, span }: { label: string; value: string; span?: boolean }) {
  return (
    <div className={`flex flex-col gap-1.5 ${span ? "sm:col-span-2" : ""}`}>
      <span className="text-[13px] font-semibold">{label}</span>
      <p className="flex min-h-11 items-center rounded-[10px] bg-crema/60 dark:bg-elevado/60 px-3 text-sm">{value}</p>
    </div>
  );
}

export function FieldErrorFor({ name }: { name: string }) {
  const error = useContext(FormErrorsContext)[name];
  return error ? <span role="alert" className="text-xs font-medium text-naranja-texto dark:text-naranja-claro sm:col-span-2">{error}</span> : null;
}

/** Error del campo `name` en el formulario que lo contiene (para campos personalizados). */
export function useFieldError(name: string): string | undefined {
  return useContext(FormErrorsContext)[name];
}
