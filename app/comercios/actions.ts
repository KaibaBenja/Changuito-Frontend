"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import type { Review } from "@/lib/comercios";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string; status?: number };

type ReviewDto = {
  id: string;
  score: number;
  commentary?: string | null;
  userId: string;
  userName?: string | null;
  retailId: string;
  createdAt: string;
};

function toActionError(error: unknown): { ok: false; error: string; status?: number } {
  if (error instanceof ApiError) {
    if (error.status === 401) redirect("/salir");
    const firstFieldError = Object.values(error.fieldErrors)[0]?.[0];
    return { ok: false, error: firstFieldError || error.message, status: error.status };
  }
  return { ok: false, error: "Ocurrió un error inesperado. Probá de nuevo." };
}

export async function createReviewAction(
  retailId: string,
  score: number,
  commentary: string,
): Promise<ActionResult<Review>> {
  try {
    const dto = await apiFetch<ReviewDto>("/api/reviews", {
      method: "POST",
      json: { retailId, score, commentary: commentary.trim() || null },
    });
    revalidatePath(`/comercios/${retailId}`);
    revalidatePath("/mapa");
    return {
      ok: true,
      data: {
        id: dto.id,
        retailId: dto.retailId,
        userName: dto.userName?.trim() || "Vos",
        score: Number(dto.score),
        commentary: dto.commentary ?? undefined,
        createdAt: dto.createdAt,
      },
    };
  } catch (error) {
    return toActionError(error);
  }
}

export async function createReportAction(
  priceId: string,
  newValue: number,
  description?: string,
): Promise<ActionResult> {
  try {
    await apiFetch("/api/reports", {
      method: "POST",
      json: {
        priceId,
        newValue,
        description: description?.trim() || null,
      },
    });
    return { ok: true, data: undefined };
  } catch (error) {
    return toActionError(error);
  }
}
