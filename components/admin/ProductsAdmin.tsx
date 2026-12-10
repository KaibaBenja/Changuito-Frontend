"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { deleteProduct, saveProduct } from "@/app/actions/catalogo";
import { AdminHeader, ConfirmDelete, inputClass, RowActions } from "@/components/admin/shared";
import { Field, ModalButtons } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Modal";
import { Toast, useToast } from "@/components/ui/Toast";
import type { Category, Product } from "@/lib/catalogo";
import { normalizeText, plural } from "@/lib/format";
import { productSchema, type ProductInput } from "@/lib/schemas";

const EMPTY: ProductInput = { name: "", brand: "", unitOfMeasurement: "", categoryId: "", image: "", description: "" };

export function ProductsAdmin({ products, categories, retailCounts }: {
  products: Product[];
  categories: Category[];
  retailCounts: Record<string, number>;
}) {
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [editing, setEditing] = useState<ProductInput | null>(null);
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [pending, startTransition] = useTransition();
  const [toast, showToast] = useToast();

  const q = normalizeText(query.trim());
  const visible = products.filter((p) =>
    (!categoryId || p.categoryId === categoryId) && (!q || normalizeText(`${p.name} ${p.brand}`).includes(q)));
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));

  function confirmDelete() {
    if (!toDelete) return;
    const { id, name } = toDelete;
    startTransition(async () => {
      const result = await deleteProduct(id);
      setToDelete(null);
      showToast(result.ok ? `${name} eliminado` : (result.message ?? "No se pudo eliminar."));
    });
  }

  return (
    <>
      <AdminHeader title="Gestión de productos" action="Nuevo producto" onAction={() => setEditing(EMPTY)} />
      <section aria-label="Productos" className="appear rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-5">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex-[1_1_220px] sm:max-w-sm">
            <span className="sr-only">Buscar producto o marca</span>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar producto o marca…" className={inputClass} />
          </label>
          <label>
            <span className="sr-only">Filtrar por categoría</span>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={inputClass}>
              <option value="">Todas las categorías</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <span className="text-sm text-texto-suave dark:text-noche-suave" aria-live="polite">{plural(visible.length, "producto", "productos")}</span>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-xs text-texto-suave dark:text-noche-suave">
              <tr className="border-b border-borde dark:border-noche-borde">
                {["Producto", "Marca", "Categoría", "Unidad", "Precios", "Acciones"].map((h) => (
                  <th key={h} scope="col" className="px-2 py-2 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-borde dark:divide-noche-borde">
              {visible.map((p) => (
                <tr key={p.id}>
                  <th scope="row" className="px-2 py-3 font-bold">{p.name}</th>
                  <td className="px-2 py-3">{p.brand}</td>
                  <td className="px-2 py-3">{categoryName.get(p.categoryId) ?? "—"}</td>
                  <td className="px-2 py-3 text-texto-suave dark:text-noche-suave">{p.unitOfMeasurement}</td>
                  <td className="px-2 py-3 text-texto-suave dark:text-noche-suave">{plural(retailCounts[p.id] ?? 0, "comercio", "comercios")}</td>
                  <td className="px-2 py-3">
                    <RowActions name={p.name} onDelete={() => setToDelete(p)}
                      onEdit={() => setEditing({ ...p, description: p.description ?? "" })} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {visible.length === 0 && <p className="py-10 text-center text-sm text-texto-suave dark:text-noche-suave">No hay productos para mostrar.</p>}
      </section>

      <Modal open={editing !== null} onClose={() => setEditing(null)} labelledBy="producto-titulo">
        {editing && (
          <ProductForm key={editing.id ?? "nuevo"} initial={editing} categories={categories} onCancel={() => setEditing(null)}
            onSaved={(name) => { setEditing(null); showToast(`${name} guardado`); }} />
        )}
      </Modal>
      <ConfirmDelete name={toDelete?.name ?? null} pending={pending} onCancel={() => setToDelete(null)} onConfirm={confirmDelete} />
      <Toast message={toast} />
    </>
  );
}

function ProductForm({ initial, categories, onCancel, onSaved }: {
  initial: ProductInput;
  categories: Category[];
  onCancel: () => void;
  onSaved: (name: string) => void;
}) {
  const { register, handleSubmit, setError, formState: { errors } } =
    useForm<ProductInput>({ resolver: zodResolver(productSchema), defaultValues: initial });
  const [pending, startTransition] = useTransition();

  const submit = handleSubmit((values) => {
    startTransition(async () => {
      const result = await saveProduct(values);
      if (result.ok) return onSaved(values.name);
      for (const [field, message] of Object.entries(result.errors ?? {})) setError(field as keyof ProductInput, { message });
      if (result.message) setError("root", { message: result.message });
    });
  });

  const bind = (field: Exclude<keyof ProductInput, "id">) => ({
    id: `producto-${field}`,
    ...register(field),
    "aria-invalid": !!errors[field] || undefined,
    "aria-describedby": errors[field] ? `producto-${field}-error` : undefined,
    className: inputClass,
  });

  return (
    <form onSubmit={submit} noValidate className="flex max-h-[70vh] flex-col gap-3 overflow-y-auto px-0.5">
      <h2 id="producto-titulo" className="font-titulo text-xl font-extrabold">{initial.id ? "Editar producto" : "Nuevo producto"}</h2>
      <Field id="producto-name" label="Nombre" error={errors.name?.message}><input {...bind("name")} /></Field>
      <Field id="producto-brand" label="Marca" error={errors.brand?.message}><input {...bind("brand")} /></Field>
      <Field id="producto-unitOfMeasurement" label="Unidad de medida" error={errors.unitOfMeasurement?.message}>
        <input {...bind("unitOfMeasurement")} placeholder="Ej.: 1 kg" />
      </Field>
      <Field id="producto-categoryId" label="Categoría" error={errors.categoryId?.message}>
        <select {...bind("categoryId")}>
          <option value="">Elegí una categoría</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <Field id="producto-image" label="Imagen (URL, opcional)" error={errors.image?.message}><input {...bind("image")} placeholder="https://" /></Field>
      <Field id="producto-description" label="Descripción (opcional)" error={errors.description?.message}><input {...bind("description")} /></Field>
      {errors.root && <p role="alert" className="text-sm font-medium text-naranja-texto dark:text-naranja-claro">{errors.root.message}</p>}
      <ModalButtons onCancel={onCancel} submitLabel="Guardar" pending={pending} />
    </form>
  );
}
