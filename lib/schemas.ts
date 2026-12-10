import { z } from "zod";
import { parsePrice } from "@/lib/format";

// Reglas de los formularios (las mismas del backend), usadas en el navegador y en los Server Actions.

const required = (max: number) =>
  z.string().trim().min(1, "Este dato es obligatorio.").max(max, `Máximo ${max} caracteres.`);

const optionalUrl = z.string().trim().max(500, "Máximo 500 caracteres.")
  .refine((v) => !v || /^https?:\/\/\S+$/i.test(v), "Usá una dirección que empiece con http:// o https://.");

const coordinate = (limit: number) =>
  z.string().trim().refine((v) => v !== "" && Math.abs(Number(v)) <= limit, `Número entre -${limit} y ${limit}, con punto decimal.`);

export const listSchema = z.object({
  name: z.string().trim().min(1, "Ingresá un nombre.").max(100, "Máximo 100 caracteres."),
  price: z.string()
    .refine((v) => !Number.isNaN(parsePrice(v)), "Ingresá un precio de referencia.")
    .refine((v) => !(parsePrice(v) < 0), "El precio no puede ser negativo."),
});

export const suggestionSchema = (published: number) =>
  z.object({
    price: z.string()
      .refine((v) => parsePrice(v) > 0, "Ingresá el precio que viste en góndola.")
      .refine((v) => !(Math.abs(parsePrice(v) - published) < 1), "Es igual al precio publicado. Revisá el monto."),
    description: z.string().trim().max(280, "Máximo 280 caracteres."),
  });

export const productSchema = z.object({
  id: z.string().optional(),
  name: required(100),
  brand: required(100),
  unitOfMeasurement: required(20),
  categoryId: z.string().min(1, "Elegí una categoría."),
  image: optionalUrl.refine((v) => v !== "", "La imagen es obligatoria."),
  description: z.string().trim().max(1000, "Máximo 1000 caracteres."),
});

export const retailSchema = z.object({
  id: z.string().optional(),
  name: required(100),
  zone: required(100),
  dataSource: z.string(),
  url: optionalUrl,
  streetName: required(100),
  number: z.string().refine((v) => Number.isInteger(Number(v)) && Number(v) > 0, "Ingresá una altura mayor a 0."),
  latitude: coordinate(90),
  longitude: coordinate(180),
  /** Un elemento por día (0 = domingo). Vacíos = cerrado. */
  hours: z.array(z.object({ opening: z.string(), closing: z.string() })).refine(
    (days) => days.every(({ opening, closing }) => (!opening && !closing) || (!!opening && closing > opening)),
    "En cada día abierto, completá los dos horarios y que el cierre sea posterior.",
  ),
});

export type ProductInput = z.infer<typeof productSchema>;
export type RetailInput = z.infer<typeof retailSchema>;
