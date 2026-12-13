"use client";

import Link from "next/link";
import { Suspense, useId, useState, type CSSProperties, type FormEvent } from "react";
import { createReviewAction } from "@/app/comercios/actions";
import { MessageIcon, StarIcon } from "@/components/ui/Icons";
import { StarPicker, Stars } from "@/components/ui/Stars";
import { Toast, useToast } from "@/components/ui/Toast";
import { useUser } from "@/components/providers/UserProvider";
import type { Retail, Review } from "@/lib/comercios";
import { formatDate, initials } from "@/lib/format";

export function ReviewsSection({ retail, initialReviews }: { retail: Retail; initialReviews: Review[] }) {
  const [reviews, setReviews] = useState(initialReviews);
  const [toast, showToast] = useToast();

  const average = reviews.length ? reviews.reduce((s, r) => s + r.score, 0) / reviews.length : 0;
  const bars = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => Math.round(r.score) === star).length;
    return { star, count, percent: reviews.length ? (count / reviews.length) * 100 : 0 };
  });

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <section aria-labelledby="calificacion-titulo" className="appear rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-5 [animation-delay:60ms]">
        <h2 id="calificacion-titulo" className="font-titulo text-base font-extrabold">Calificación</h2>
        <div className="mt-3 flex items-center gap-5">
          <div className="text-center">
            <p className="font-titulo text-[40px] font-extrabold leading-none tabular-nums text-verde dark:text-menta">
              {reviews.length ? average.toFixed(1).replace(".", ",") : "—"}
            </p>
            <Stars value={average} className="mt-1" />
            <p className="mt-1 text-[11px] text-texto-suave dark:text-noche-suave">{reviews.length ? `${reviews.length} opiniones` : "Sin opiniones"}</p>
          </div>
          <div className="flex flex-1 flex-col gap-1.5">
            {bars.map((bar) => (
              <div key={bar.star} className="flex items-center gap-2">
                <span className="flex w-6 items-center gap-0.5 text-[11px] tabular-nums text-texto-suave dark:text-noche-suave">{bar.star}<StarIcon size={10} filled /></span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-crema dark:bg-elevado" role="img" aria-label={`${bar.count} con ${bar.star} estrellas`}>
                  <div className={`bar-grow h-full rounded-full ${bar.star >= 4 ? "bg-verde" : bar.star === 3 ? "bg-mostaza" : "bg-naranja"}`}
                    style={{ width: `${bar.percent}%` }} />
                </div>
                <span className="w-5 text-right text-[11px] tabular-nums text-texto-suave dark:text-noche-suave">{bar.count}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="opiniones-titulo" className="appear rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-5 [animation-delay:90ms]">
        <h2 id="opiniones-titulo" className="font-titulo text-lg font-extrabold">Opiniones de compradores</h2>
        <p className="mt-0.5 text-sm text-texto-suave dark:text-noche-suave">Lo que dice la comunidad sobre {retail.name}.</p>

        <Suspense fallback={<div className="mt-4 h-48 animate-pulse rounded-2xl bg-crema/60 dark:bg-elevado/60" />}>
          <ReviewForm retailId={retail.id} onPublished={(review) => {
            setReviews((prev) => [review, ...prev]);
            showToast("Reseña publicada. ¡Gracias!");
          }} />
        </Suspense>

        <ul className="mt-5 flex flex-col gap-3">
          {reviews.length === 0 ? (
            <li className="rounded-xl border border-dashed border-borde dark:border-noche-borde px-4 py-8 text-center text-sm text-texto-suave dark:text-noche-suave">
              Todavía no hay reseñas de este comercio. ¡Podés ser el primero!
            </li>
          ) : reviews.map((review, i) => (
            <li key={review.id} className="list-card rounded-xl border border-borde dark:border-noche-borde p-4" style={{ "--i": Math.min(i, 6) } as CSSProperties}>
              <div className="flex items-start gap-3">
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-mostaza text-xs font-extrabold text-verde">
                  {initials(review.userName)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <p className="text-sm font-bold">{review.userName}</p>
                    <span className="text-xs text-texto-suave dark:text-noche-suave" suppressHydrationWarning>{formatDate(review.createdAt)}</span>
                  </div>
                  <Stars value={review.score} className="mt-0.5" />
                  {review.commentary && <p className="mt-1.5 text-sm leading-relaxed text-texto-suave dark:text-noche-suave">{review.commentary}</p>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <Toast message={toast} />
    </div>
  );
}

function ReviewForm({ retailId, onPublished }: { retailId: string; onPublished: (review: Review) => void }) {
  const user = useUser();
  const ids = useId();
  const [score, setScore] = useState(0);
  const [commentary, setCommentary] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!user) {
    return (
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-borde dark:border-noche-borde bg-crema/40 dark:bg-elevado/40 p-4">
        <div>
          <p className="flex items-center gap-2 text-sm font-bold"><MessageIcon size={17} className="text-verde dark:text-menta" /> ¿Querés dejar tu reseña?</p>
          <p className="mt-0.5 text-xs text-texto-suave dark:text-noche-suave">Iniciá sesión para puntuar y comentar sobre este comercio.</p>
        </div>
        <Link href="/login" className="flex h-10 items-center rounded-[10px] bg-verde px-4 text-sm font-bold text-white hover:bg-verde-oscuro">
          Iniciar sesión
        </Link>
      </div>
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (pending) return;
    if (!score) return setError("Elegí una puntuación de 1 a 5 estrellas.");
    if (commentary.trim().length < 8) return setError("Contanos un poco más: al menos 8 caracteres.");

    setPending(true);
    const result = await createReviewAction(retailId, score, commentary);
    setPending(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    // Cuando result.ok es true, result.data es siempre Review (garantizado por la acción)
    const reviewData: Review = result.data as Review;
    const fallbackName = user ? `${user.name} ${user.lastName.charAt(0)}.` : "Vos";
    onPublished({
      ...reviewData,
      userName: reviewData.userName === "Vos" ? fallbackName : reviewData.userName,
    });
    setScore(0);
    setCommentary("");
  }

  return (
    <form onSubmit={submit} noValidate className="mt-4 flex flex-col gap-3 rounded-2xl border border-borde dark:border-noche-borde bg-crema/40 dark:bg-elevado/40 p-4">
      <p className="flex items-center gap-2 text-sm font-bold"><MessageIcon size={17} className="text-verde dark:text-menta" /> Dejá tu reseña</p>
      <StarPicker value={score} onChange={(v) => { setScore(v); setError(null); }} />
      <label htmlFor={`${ids}-comentario`} className="sr-only">Comentario</label>
      <textarea id={`${ids}-comentario`} value={commentary} maxLength={400} rows={3}
        onChange={(e) => { setCommentary(e.target.value); setError(null); }}
        placeholder="¿Cómo fue tu experiencia? Precios, atención, stock…"
        aria-invalid={!!error || undefined} aria-describedby={error ? `${ids}-error` : undefined}
        className="w-full resize-none rounded-xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-3.5 py-3 outline-verde dark:outline-menta focus:outline-2 aria-invalid:border-naranja" />
      {error && <p id={`${ids}-error`} role="alert" className="text-xs font-medium text-naranja-texto dark:text-naranja-claro">{error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-texto-suave dark:text-noche-suave">{user ? `Se publica como ${user.name} ${user.lastName.charAt(0)}.` : "Se publica con tu nombre."}</p>
        <button type="submit" disabled={pending} className="h-11 rounded-[10px] bg-verde px-4.5 text-sm font-bold text-white hover:bg-verde-oscuro disabled:opacity-70">
          {pending ? "Publicando…" : "Publicar reseña"}
        </button>
      </div>
    </form>
  );
}
