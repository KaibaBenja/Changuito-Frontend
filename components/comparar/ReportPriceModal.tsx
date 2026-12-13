"use client";

import { useId, useState, type FormEvent } from "react";
import { createReportAction } from "@/app/comercios/actions";
import { Field, ModalButtons } from "@/components/ui/Form";
import { MapPinIcon, StoreIcon } from "@/components/ui/Icons";
import { Modal } from "@/components/ui/Modal";
import { ProductThumb } from "@/components/ui/ProductThumb";
import type { Price, Product } from "@/lib/catalogo";
import { retailAddress, type Retail } from "@/lib/comercios";
import { formatPrice, validatePrice } from "@/lib/format";

export type ReportTarget = { product: Product; retail: Retail; price: Price };

/**
 * Reportar un precio incorrecto. Arma lo que pide la entidad Report del backend:
 * { priceId, newValue, description } (el estado arranca en Pending).
 */
export function ReportPriceModal({ target, onClose, onSent }: {
  target: ReportTarget | null;
  onClose: () => void;
  onSent: () => void;
}) {
  const ids = useId();
  const [value, setValue] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [shown, setShown] = useState(target);

  // Formulario limpio cada vez que se abre con otro precio; mientras se cierra sigue mostrando el anterior
  if (target && target !== shown) {
    setShown(target);
    // Precio sugerido: arranca con el publicado para que el usuario solo lo corrija
    setValue(String(target.price.value));
    setDescription("");
    setError(null);
    setPending(false);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!shown || pending) return;
    const parsed = validatePrice(value, { allowZero: false, requiredMessage: "Ingresá el precio que viste en góndola." });
    if (parsed.error || parsed.value === null) return setError(parsed.error ?? "Ingresá el precio que viste en góndola.");
    if (Math.abs(parsed.value - shown.price.value) < 1) return setError("Es igual al precio publicado. Revisá el monto.");

    setPending(true);
    const result = await createReportAction(shown.price.id, parsed.value, description);
    setPending(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    onSent();
  }

  return (
    <Modal open={target !== null} onClose={onClose} labelledBy={`${ids}-titulo`}>
      <h2 id={`${ids}-titulo`} className="font-titulo text-[22px] font-extrabold">Reportar precio incorrecto</h2>
      <p className="-mt-2 text-sm text-texto-suave dark:text-noche-suave">Si viste otro precio en góndola, contanos cuál es. Lo revisa el equipo de Changuito.</p>

      {shown && (
        <div className="rounded-2xl border border-borde dark:border-noche-borde p-4">
          <div className="flex items-start gap-3">
            <ProductThumb product={shown.product} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{shown.product.name}</p>
              <p className="truncate text-xs text-texto-suave dark:text-noche-suave">{shown.product.brand} · {shown.product.unitOfMeasurement}</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] uppercase tracking-wide text-texto-suave dark:text-noche-suave">Publicado</p>
              <p className="font-titulo text-lg font-extrabold tabular-nums">{formatPrice(shown.price.value)}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-col gap-1 border-t border-dashed border-borde dark:border-noche-borde pt-3 text-xs text-texto-suave dark:text-noche-suave">
            <span className="flex items-center gap-1.5"><StoreIcon size={14} className="text-verde dark:text-menta" /> {shown.retail.name}</span>
            <span className="flex items-center gap-1.5"><MapPinIcon size={14} /> {retailAddress(shown.retail)}, {shown.retail.zone}</span>
          </div>
        </div>
      )}

      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field id={`${ids}-precio`} label="Precio que viste" error={error} hint="El precio final que figura en la góndola.">
          <input id={`${ids}-precio`} value={value} inputMode="decimal" autoFocus placeholder="$ 0"
            onChange={(e) => { setValue(e.target.value); setError(null); }}
            aria-invalid={!!error || undefined} aria-describedby={error ? `${ids}-precio-error` : `${ids}-precio-ayuda`}
            className="h-12 w-full rounded-xl border border-borde dark:border-noche-borde px-3.5 outline-verde dark:outline-menta focus:outline-2 aria-invalid:border-naranja" />
        </Field>
        <Field id={`${ids}-comentario`} label="Comentario (opcional)" hint={`${description.length}/280 caracteres`}>
          <textarea id={`${ids}-comentario`} value={description} maxLength={280} rows={3}
            onChange={(e) => setDescription(e.target.value)} aria-describedby={`${ids}-comentario-ayuda`}
            placeholder="Ej.: había una promo 2x1 con tarjeta"
            className="w-full resize-none rounded-xl border border-borde dark:border-noche-borde px-3.5 py-3 outline-verde dark:outline-menta focus:outline-2" />
        </Field>
        <ModalButtons onCancel={onClose} submitLabel={pending ? "Enviando…" : "Enviar reporte"} pending={pending} />
      </form>
    </Modal>
  );
}
