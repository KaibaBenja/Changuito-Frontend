import "server-only";
import { getSampleRetails, type Retail } from "@/lib/comercios";
import { applyChanges, readChanges } from "@/lib/demo-store";

export const RETAILS_COOKIE = "changuito_comercios";

/** Lo que se guarda de un comercio editado: horarios compactos para que entre en la cookie. */
export type StoredRetail = Omit<Retail, "schedules" | "averageScore" | "reviewsCount"> & {
  /** Un elemento por día (0 = domingo): "08:00-22:00" o "" si no abre. */
  hours: string[];
};

// Con el backend: apiFetch("/retails") + "/addresses" (las direcciones vienen aparte)
export async function getRetails(): Promise<Retail[]> {
  const samples = getSampleRetails();
  const changes = await readChanges<StoredRetail>(RETAILS_COOKIE);
  const saved = Object.fromEntries(
    Object.values(changes.saved).map(({ hours, ...retail }): [string, Retail] => {
      const sample = samples.find((s) => s.id === retail.id);
      const schedules = hours.flatMap((range, day) => {
        const [opening, closing] = range.split("-");
        return range ? [{ day, opening, closing }] : [];
      });
      return [retail.id, { ...retail, schedules, averageScore: sample?.averageScore ?? 0, reviewsCount: sample?.reviewsCount ?? 0 }];
    }),
  );
  return applyChanges(samples, { saved, removed: changes.removed });
}

export async function getRetailById(id: string): Promise<Retail | null> {
  return (await getRetails()).find((r) => r.id === id) ?? null;
}
