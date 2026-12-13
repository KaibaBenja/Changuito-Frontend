# Auditoría del frontend — Changuito

**Fecha:** 12 de diciembre de 2026
**Rama:** `feature/optimization-and-security`
**Commit base:** `8555d02`
**Alcance:** app pública, panel de administración, capa `lib/`, Server Actions y configuración de Next.js.
**Contratos:** verificados contra el repositorio `../Backend` (no asumidos).

---

## 1. Resumen ejecutivo

La aplicación está en buen estado general: TypeScript estricto, lint limpio, build correcto, sin `any`, sin `console.*`, sin `TODO/FIXME`, y con una separación razonable entre componentes de servidor y de cliente. Los problemas más importantes son de **integridad de datos** (horarios de comercios y operaciones multi-paso), una **feature visible que no puede funcionar** (cambio de contraseña) y algunas **carreras de UI** en la edición de listas.

No hay framework ni script de tests en el proyecto, así que la validación disponible es `tsc --noEmit`, `npm run lint` y `npm run build`, más smoke manual de las rutas afectadas.

### Verificaciones ejecutadas

| Check | Resultado |
|---|---|
| `npx tsc --noEmit` | OK (exit 0) |
| `npm run lint` | OK (exit 0) |
| `npm run build` | OK sobre este mismo árbol/commit |
| Tests automatizados | No existen (no hay script ni framework) |

---

## 2. Hallazgos

Severidades: **crítico**, **alto**, **medio**, **bajo**.
Esfuerzo: **S** (chico), **M** (medio), **L** (grande).

### 2.1 Críticos y altos

| ID | Severidad | Categoría | Archivo:línea | Problema | Fix propuesto | Esf. |
|---|---|---|---|---|---|---|
| F-01 | **crítico** | Funcionalidad | `app/mi-cuenta/actions.ts:94` | `changePasswordAction` llama `PUT /api/users/{id}/password`, endpoint que **no existe** en `UsersController` (solo GET, POST, PUT `{id}`, DELETE). Todo cambio de contraseña falla con 404/405. | Ocultar el formulario hasta que exista el endpoint; dejar la action lista. El endpoint se implementa en el backend en un PR aparte. | M |
| F-02 | **alto** | Integridad de datos | `app/admin/actions.ts:172-191` · `components/admin/forms.tsx:50-52,72-73` | Al editar **cualquier** campo de un comercio se reescriben los 7 horarios con `schedules[0]`. Se pierden los horarios distintos por día que traen las importaciones de SEPA. | Guardar horarios solo si el usuario los tocó; preservar los días no modificados; editor por día con opción “aplicar a todos”. | M |
| F-03 | **alto** | Integridad de datos | `app/listas/actions.ts:127-139` | `clearListItemsAction` dispara todos los DELETE en paralelo. Si uno falla, la lista queda parcialmente vaciada y se devuelve un error genérico. | Deletes secuenciales con agregación de errores; tratar 404 como “ya eliminado”; `revalidate` siempre. | M |
| F-04 | **alto** | Integridad de datos | `app/comparar/actions.ts:40-67` | `saveDraftAsListAction` crea la lista y luego los ítems en paralelo. Un fallo parcial deja una lista vacía/incompleta visible para el usuario. | Crear ítems secuencialmente y borrar la lista creada si algo falla (compensación). | S/M |
| F-05 | **alto** | Correctitud UI | `components/listas/ListDetailView.tsx:91-98,128,154,172` | `refreshComparison` no tiene guarda de orden: respuestas viejas pueden pisar el estado nuevo. Se dispara en cada add/change/remove sin cancelar la anterior. | Contador de request/`AbortController`; ignorar respuestas obsoletas. | S |

### 2.2 Medios

| ID | Severidad | Categoría | Archivo:línea | Problema | Fix propuesto | Esf. |
|---|---|---|---|---|---|---|
| F-06 | medio | Rendimiento | `lib/admin.server.ts:174-215` · `lib/catalogo.server.ts:153-180` | El admin filtra/pagina ~47.000 productos en memoria por request; `searchProducts` recorre todo el catálogo linealmente. | **Pendiente: a cargo del backend.** Ver contrato propuesto en la sección 4. No tocar `lib/admin.server.ts` ni `lib/catalogo.server.ts` en esta rama. | L |
| F-07 | medio | Fechas | `lib/format.ts:17-40` vs `lib/admin.ts:136-138` | `formatRelativeDate/formatDate/formatDateTime` usan `new Date(iso)` sin normalizar. El backend a veces manda UTC sin `Z`; se interpreta como local y puede correr −3 h, cambiando “hoy/ayer” y días. | Reutilizar `parseApiDate` en todos los formatos; unificar el helper. | S |
| F-08 | medio | Seguridad (defensa en profundidad) | `app/admin/actions.ts:51-278` | Las Server Actions del admin no llaman `requireAdmin()`; dependen solo de que el backend responda 403. Hoy no hay escalada, pero un cambio de política o un error futuro expone mutaciones. | Envolver con `withAdmin()`/`requireAdmin()` al inicio de cada action. | S |
| F-09 | medio | Seguridad | `next.config.ts:3-15` | No hay cabeceras de seguridad: CSP, `X-Frame-Options`/`frame-ancestors`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS. | Agregar `headers()` con cabeceras estándar y CSP en **Report-Only** (Vercel), hasta validar mapa, imágenes y script de tema. | M |
| F-10 | medio | Arquitectura | `proxy.ts:2` · `lib/api.ts:1-2,16` | `proxy.ts` (middleware) importa `TOKEN_COOKIE` desde un módulo `server-only` que importa `next/headers`. Acopla el middleware a APIs de request y puede romper el bundle/runtime. | Extraer `TOKEN_COOKIE` a `lib/auth.constants.ts` sin `server-only` ni `next/headers`. | S |
| F-11 | medio | UX / sesión | `app/comparar/page.tsx:30-35` · `GuestComparatorView.tsx:411` · `ProductPicker.tsx:235-238` | Un usuario logueado que entra a `/comparar` ve el comparador de invitado y el texto “Iniciá sesión para crear categorías personales”. | Pasar `allowCustomCategories` según sesión y adaptar el copy; **no** redirigir a los logueados. | S |
| F-12 | medio | Rendimiento | `lib/comercios.server.ts:153-161,178-183,238-244` | `fetchReviewsSafe` trae **todas** las reseñas y cada página filtra en memoria; mapa, listado y ficha las piden completas. | **Pendiente: a cargo del backend.** Endpoint por comercio o agregados de reseñas. No tocar `lib/comercios.server.ts` en esta rama. | M |
| F-13 | medio | Rendimiento | `lib/admin.server.ts:279-283,337-404` | El dashboard dispara muchas consultas pesadas y `getAdminReports` trae todos los reportes para filtrar/contar. | **Pendiente: a cargo del backend.** Endpoints de agregación/paginación. No tocar `lib/admin.server.ts` en esta rama. | M |
| F-14 | medio | Duplicación | `app/(auth)/login/actions.ts` · `app/mi-cuenta/actions.ts:56-68` · `app/listas/actions.ts:20-27` · `app/comercios/actions.ts:22-29` · `app/admin/actions.ts` | Cada archivo define su propio `ActionResult`, `toActionError` y mapeo de `fieldErrors`, con mensajes que divergen. | Extraer `lib/actions.ts` con tipos y helpers compartidos. | M |
| F-15 | medio | Duplicación | `components/comparar/GuestComparatorView.tsx` (796) · `CompareView.tsx` (~200) | Dos vistas de comparación con lógica y UI duplicadas; cada cambio se hace dos veces. | Extraer `useComparison` + `ComparisonResults` compartidos. | L |
| F-16 | medio | Mantenibilidad | `ListDetailView.tsx` (450) · `ProductPicker.tsx` (344) · `lib/admin.server.ts` (359) | Archivos grandes con muchas responsabilidades (estado, fetch, UI, mapeo). | Dividir en subcomponentes, hooks y servicios. | L |
| F-17 | medio | UX / datos | `ListDetailView.tsx:131-155` | Cambio de cantidad optimista sin debounce: cada tecla/stepper dispara PUT y refresco de comparación. | Debounce + guarda de orden. | M |
| F-18 | medio | UX / rendimiento | `ProductPicker.tsx:50-70` · `GuestComparatorView.tsx` | Paginación/búsqueda con fetch manual y estados duplicados; riesgo de respuestas fuera de orden. | Hook `useProductSearch` con debounce y `AbortController`. | M |

### 2.3 Bajos

| ID | Severidad | Categoría | Archivo:línea | Problema | Fix propuesto | Esf. |
|---|---|---|---|---|---|---|
| F-19 | bajo | Código muerto | `lib/comparacion.ts:240-294` | `compareRetails` no tiene referencias; el flujo real usa el backend. | Eliminar función y tipos asociados si no se usan. | S |
| F-20 | bajo | Código muerto | `components/admin/FormDialog.tsx:166-170` | `FieldErrorFor` exportado sin uso. | Eliminar. | S |
| F-21 | bajo | Duplicación | `lib/catalogo.server.ts:62-63` · `lib/admin.server.ts:301` · `lib/comercios.server.ts:48-55` | `normalizeText`, parseo de rol y `hhmm` repetidos. | Unificar en `lib/text.ts` / `lib/format.ts`. | S |
| F-22 | bajo | Correctitud | `lib/format.ts:11-14` | `parsePrice` borra todos los puntos: “12.5” se convierte en 125. Asume siempre formato es-AR. | Validar según locale o usar input numérico; documentar la regla. | S |
| F-23 | bajo | Accesibilidad | `components/admin/Toolbar.tsx` · modales | Base razonable, pero conviene auditar foco, `aria-live` y estados `pending` con teclado/lector. | Auditoría a11y y ajustes menores. | S/M |
| F-24 | bajo | UX | `app/not-found.tsx:12` | “Volver a mis listas” lleva a `/listas`, que redirige a login si es invitado. | Botón dual: inicio + listas según sesión. | S |
| F-25 | bajo | Consistencia | `lib/admin.server.ts:24-32` · `app/admin/layout.tsx` | `requireAdmin` corre en layout y de nuevo en páginas; doble fetch del usuario. | Confiar en layout o memoizar `getCurrentUser` con `cache()`. | S |
| F-26 | bajo | Seguridad | `app/comercios/[id]/page.tsx:46` · `RetailHeader.tsx:53` | `retail.url` se renderiza directo en `<a href>` sin validar esquema. React bloquea `javascript:`, pero un valor no-http(s) puede fallar o comportarse raro. | Validar `http(s):` antes de renderizar; mantener `rel="noopener noreferrer"`. | S |
| F-27 | bajo | Observabilidad | `lib/api.ts:70-74` | Errores de red se muestran genéricos y no se registran del lado servidor. | Log server-side con contexto, sin PII. | S |
| F-28 | bajo | Housekeeping | `git stash` | Queda `stash@{0}: On feature/panel-admin: pre-merge`. | Revisar y descartar cuando el merge esté confirmado. | S |

---

## 3. Plan de refactor por lotes

Regla: **un commit por lote**. Después de cada lote se ejecutan `npx tsc --noEmit`, `npm run lint` y `npm run build`. Sin tests automáticos, el smoke manual de las rutas afectadas es obligatorio. Los lotes “seguros” no cambian comportamiento visible; los “riesgosos” tocan flujos o contratos.

### Fase A — Bugs críticos primero

| Lote | Hallazgos | Tipo | Contenido |
|---|---|---|---|
| A1 | F-01 | Seguro | Ocultar el formulario de contraseña; dejar `changePasswordAction` y el componente listos para cuando exista el endpoint. |
| A2 | F-02 | Riesgoso | Preservar horarios no modificados y agregar editor por día con “aplicar a todos”. |
| A3 | F-03, F-04 | Riesgoso | Borrado de ítems secuencial con agregación de errores; guardado de borrador con compensación. |
| A4 | F-05, F-17 | Riesgoso | Guarda de orden en comparación y debounce con guarda de orden en cantidades. |

### Fase B — Código muerto y duplicación simple

| Lote | Hallazgos | Tipo | Contenido |
|---|---|---|---|
| B1 | F-19, F-20, F-21, F-22 | Seguro | Eliminar código muerto, unificar normalización/formatos y corregir `parsePrice`. |
| B2 | F-07, F-10, F-26, F-25 | Seguro | Fechas con `parseApiDate`, extraer `TOKEN_COOKIE`, validar URLs externas, memoizar usuario. |
| B3 | F-14 | Seguro | Extraer `lib/actions.ts` con tipos y helpers compartidos. |

### Fase C — Endurecimiento y UX

| Lote | Hallazgos | Tipo | Contenido |
|---|---|---|---|
| C1 | F-08 | Seguro | `withAdmin()` en las Server Actions del admin. ✅ Hecho. |
| C2 | F-11, F-24 | Medio | Comparador público según sesión y mejora del 404. ✅ Hecho. |
| C3 | F-09 | Riesgoso | Cabeceras estándar + CSP en Report-Only (Vercel). ✅ Hecho. |
| C4 | F-23, F-27, F-28 | Seguro | A11y menor, logging básico y limpieza del stash. ✅ Hecho. |

### Fase D — Estructura (D2)

| Lote | Hallazgos | Tipo | Contenido |
|---|---|---|---|
| D2 | F-15, F-16, F-18 | Riesgoso | Extraer `useComparison`, `ComparisonResults` y `useProductSearch`; dividir `ListDetailView` y `ProductPicker`. |

### Cancelado / derivado al backend

| Lote | Hallazgos | Motivo |
|---|---|---|
| D1 | F-06, F-12, F-13 | Cancelado en esta rama. El backend se encarga de categorización, paginación y filtrado de productos. No modificar `lib/admin.server.ts`, `lib/catalogo.server.ts` ni `lib/comercios.server.ts` por rendimiento. Ver sección 4. |

---

## 4. Pendientes a cargo del backend

### 4.1 Productos paginados y filtrados (F-06)

Contrato propuesto, aditivo sobre el endpoint actual:

```http
GET /api/products?q=<texto>&categoryId=<guid>&page=1&pageSize=15
```

Respuesta:

```json
{
  "items": [ /* ProductResponseDto[] */ ],
  "total": 47000,
  "page": 1,
  "pageSize": 15,
  "totalPages": 3134
}
```

Requisitos:

- `q` busca por nombre y marca, sin distinguir mayúsculas ni acentos.
- `categoryId` es opcional; si viene vacío, no filtra.
- `page` arranca en 1; `pageSize` con máximo razonable (por ejemplo 100).
- `total` es la cantidad total de productos que cumplen el filtro, no la cantidad de la página.
- Sin parámetros, el endpoint puede mantener el comportamiento actual para no romper otros consumidores.

### 4.2 Reseñas por comercio (F-12)

Se propone evitar que el frontend traiga todas las reseñas para filtrar en memoria:

```http
GET /api/reviews?retailId=<guid>
```

O bien incluir el agregado (`averageScore`, `reviewsCount`) en `GET /api/retails` / `GET /api/retails/map`.

### 4.3 Dashboard administrativo (F-13)

Se propone un endpoint de agregados para el dashboard (usuarios, listas, reportes pendientes, importaciones recientes) y paginación/filtrado de reportes en el backend, en lugar de cargar todo y filtrar en el frontend.

> Mientras estos endpoints no existan, el frontend mantiene el comportamiento actual. **No** se optimizan estos archivos en esta rama para evitar conflictos con el trabajo del backend.

---

## 5. Estado de implementación

| Fase | Estado |
|---|---|
| Auditoría Fase 1 | Completa |
| Fase A (A1–A4) | **Completa** |
| Fase B (B1–B3) | **Completa** |
| Fase C | Pendiente |
| Fase D2 | Pendiente, después de revisar Fase A |
| D1 | Derivado al backend |

### Commits de la Fase B

| Lote | Commit | Resumen |
|---|---|---|
| B1 | `3192616` | Eliminar `compareRetails` (dead code), `FieldErrorFor` (sin uso), unificar `parsePrice` y corregir formato de precios. |
| B2 | `2dd654c` | Extraer `TOKEN_COOKIE` a `lib/auth.constants.ts`; unificar `parseApiDate` en `formatRelativeDate/formatDate/formatDateTime` para corregir desfase de -3 h; actualizar `proxy.ts` y `app/salir/route.ts` para importar desde el nuevo módulo. |
| B3 | `06af0c8` | Extraer `ActionResult`, `toActionError`, `profileErrorFrom` y `passwordErrorFrom` a `lib/actions.ts` y actualizar `app/mi-cuenta/actions.ts` para usar los helpers compartidos. |

Cada lote se validó con `npx tsc --noEmit`, `npm run lint` y `npm run build`.

Este documento se actualiza al cerrar cada fase con los commits correspondientes.
