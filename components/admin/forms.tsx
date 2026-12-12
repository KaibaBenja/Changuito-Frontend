import {
  saveCategoryAction,
  saveProductAction,
  savePriceAction,
  saveRetailAction,
} from "@/app/admin/actions";
import { DATA_SOURCE_OPTIONS, dataSourceLabel, formatMoney, type AdminCategory, type AdminPrice, type AdminProduct, type AdminRetail } from "@/lib/admin";
import { FormDialog, ReadOnlyField, SelectField, TextAreaField, TextField } from "./FormDialog";
import { ProductSearchField } from "./ProductSearchField";
import { btnPrimary } from "./ui";

// Formularios en modal de cada sección. Se arman en el servidor con los datos de la fila
// y se pasan al FormDialog (cliente) como `children`.

export function CategoryFormDialog({ category }: { category?: AdminCategory }) {
  return (
    <FormDialog
      action={saveCategoryAction}
      title={category ? "Editar categoría" : "Nueva categoría"}
      triggerLabel={category ? "Editar" : "+ Nueva categoría"}
      triggerClassName={category ? undefined : btnPrimary}
      hidden={category ? { id: category.id } : undefined}
    >
      <TextField name="name" label="Nombre" defaultValue={category?.name} placeholder="Almacén" span />
      <TextAreaField name="description" label="Descripción" defaultValue={category?.description} placeholder="Aceites, fideos, arroz, infusiones" span />
    </FormDialog>
  );
}

export function ProductFormDialog({ product, categories }: { product?: AdminProduct; categories: { id: string; name: string }[] }) {
  return (
    <FormDialog
      action={saveProductAction}
      title={product ? "Editar producto" : "Nuevo producto"}
      triggerLabel={product ? "Editar" : "+ Nuevo producto"}
      triggerClassName={product ? undefined : btnPrimary}
      hidden={product ? { id: product.id } : undefined}
    >
      <TextField name="name" label="Nombre" defaultValue={product?.name} placeholder="Yerba mate con palo 1 kg" span />
      <TextField name="brand" label="Marca" defaultValue={product?.brand} placeholder="Don Rulo" />
      <SelectField name="categoryId" label="Categoría" defaultValue={product?.categoryId} placeholder="Elegí una categoría"
        options={categories.map((c) => ({ value: c.id, label: c.name }))} />
      <TextField name="unitOfMeasurement" label="Unidad de medida" defaultValue={product?.unitOfMeasurement} placeholder="kilo, litro, unidad…" />
      <TextField name="image" label="URL de la imagen" defaultValue={product?.image} placeholder="https://…" inputMode="url" />
      <TextAreaField name="description" label="Descripción (opcional)" defaultValue={product?.description} placeholder="Yerba elaborada con palo…" span />
    </FormDialog>
  );
}

export function RetailFormDialog({ retail }: { retail?: AdminRetail }) {
  // El horario del formulario se carga igual para los 7 días: se muestra el de hoy como punto de partida
  const sample = retail?.schedules[0];
  const sources = [...DATA_SOURCE_OPTIONS] as { value: string; label: string }[];
  if (retail?.dataSource && !sources.some((o) => o.value.toLowerCase() === retail.dataSource.toLowerCase())) {
    sources.push({ value: retail.dataSource, label: dataSourceLabel(retail.dataSource) });
  }

  return (
    <FormDialog
      action={saveRetailAction}
      title={retail ? "Editar supermercado" : "Nuevo supermercado"}
      triggerLabel={retail ? "Editar" : "+ Nuevo supermercado"}
      triggerClassName={retail ? undefined : btnPrimary}
      hidden={retail ? { id: retail.id, addressId: retail.addressId ?? "" } : undefined}
    >
      <TextField name="name" label="Nombre" defaultValue={retail?.name} placeholder="Súper Centro" />
      <TextField name="zone" label="Zona" defaultValue={retail?.zone} placeholder="Centro" />
      <TextField name="street" label="Calle" defaultValue={retail?.street} placeholder="Av. 3 de Abril" />
      <TextField name="streetNumber" label="Altura" defaultValue={retail?.streetNumber || ""} placeholder="1250" inputMode="numeric" />
      <TextField name="latitude" label="Latitud" defaultValue={retail?.latitude} placeholder="-27.4692" inputMode="decimal" />
      <TextField name="longitude" label="Longitud" defaultValue={retail?.longitude} placeholder="-58.8306" inputMode="decimal" />
      <TextField name="opening" label="Abre" type="time" defaultValue={sample?.opening} hint="Se aplica a los 7 días." />
      <TextField name="closing" label="Cierra" type="time" defaultValue={sample?.closing} />
      <SelectField name="dataSource" label="Fuente de datos" defaultValue={retail?.dataSource || "Manual"} options={sources} />
      <TextField name="url" label="URL del sitio (opcional)" defaultValue={retail?.url} placeholder="https://…" inputMode="url" />
    </FormDialog>
  );
}

export function PriceFormDialog({ price, retails }: { price?: AdminPrice; retails: { id: string; label: string }[] }) {
  return (
    <FormDialog
      action={savePriceAction}
      title={price ? "Editar precio" : "Cargar precio"}
      triggerLabel={price ? "Editar" : "+ Cargar precio"}
      triggerClassName={price ? undefined : btnPrimary}
      hidden={price ? { id: price.id, source: price.source } : { source: "Manual" }}
    >
      {price ? (
        <>
          <ReadOnlyField label="Producto" value={price.productName} span />
          <ReadOnlyField label="Supermercado · sucursal" value={price.retailName} span />
        </>
      ) : (
        <>
          <ProductSearchField />
          <SelectField name="retailId" label="Supermercado y sucursal" defaultValue="" placeholder="Elegí un supermercado" span
            options={retails.map((r) => ({ value: r.id, label: r.label }))} />
        </>
      )}
      <TextField name="value" label="Valor ($)" defaultValue={price ? String(price.value).replace(".", ",") : ""} placeholder="4180,50" inputMode="decimal"
        hint={price ? `Valor actual: ${formatMoney(price.value)}` : undefined} />
      <TextField name="quantity" label="Cantidad de la presentación" defaultValue={price?.quantity} placeholder="1 kg" />
    </FormDialog>
  );
}

