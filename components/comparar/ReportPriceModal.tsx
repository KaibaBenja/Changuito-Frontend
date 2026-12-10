"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useId, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { createReportAction } from "@/app/comercios/actions";
import { Field, ModalButtons } from "@/components/ui/Form";
import { MapPinIcon, StoreIcon } from "@/components/ui/Icons";
import { Modal } from "@/components/ui/Modal";
import { ProductThumb } from "@/components/ui/ProductThumb";
import type { Price, Product } from "@/lib/catalogo";
import { retailAddress, type Retail } from "@/lib/comercios";
import { formatPrice, parsePrice } from "@/lib/format";
import { suggestionSchema } from "@/lib/schemas";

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
  const [shown, setShown] = useState(target);
  // Mientras se cierra sigue mostrando el precio anterior
  if (target && target !== shown) setShown(target);

  const { register, handleSubmit, reset, setError, control, formState: { errors } } = useForm({
    resolver: zodResolver(suggestionSchema(shown?.price.value ?? 0)),
    defaultValues: { price: "", description: "" },
  });
  const description = useWatch({ control, name: "description" });

  // Formulario limpio cada vez que se abre
  useEffect(() => {
    if (target) reset();
  }, [target, reset]);

  const [pending, startTransition] = useTransition();

  const submit = handleSubmit(({ price, description }) => {
    if (!shown) return;
    startTransition(async () => {
      const result = await createReportAction(shown.price.id, parsePrice(price), description);
      if (!result.ok) return setError("price", { message: result.error });
      onSent();
    });
  });

  return (
    <Modal open={target !== null} onClose={onClose} labelledBy={`${ids}-titulo`}>
      <h2 id={`${ids}-titulo`} className="font-titulo text-[22px] font-extrabold">Sugerir precio</h2>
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
        <Field id={`${ids}-precio`} label="Precio que viste" error={errors.price?.message} hint="El precio final que figura en la góndola.">
          <input id={`${ids}-precio`} {...register("price")} inputMode="decimal" autoFocus placeholder="$ 0"
            aria-invalid={!!errors.price || undefined} aria-describedby={errors.price ? `${ids}-precio-error` : `${ids}-precio-ayuda`}
            className="h-12 w-full rounded-xl border border-borde dark:border-noche-borde px-3.5 outline-verde focus:outline-2 aria-invalid:border-naranja dark:aria-invalid:border-naranja" />
        </Field>
        <Field id={`${ids}-comentario`} label="Comentario (opcional)" hint={`${description.length}/280 caracteres`}>
          <textarea id={`${ids}-comentario`} {...register("description")} maxLength={280} rows={3}
            aria-describedby={`${ids}-comentario-ayuda`}
            placeholder="Ej.: había una promo 2x1 con tarjeta"
            className="w-full resize-none rounded-xl border border-borde dark:border-noche-borde px-3.5 py-3 outline-verde focus:outline-2" />
        </Field>
        <ModalButtons onCancel={onClose} submitLabel={pending ? "Enviando…" : "Enviar sugerencia"} pending={pending} />
      </form>
    </Modal>
  );
}
