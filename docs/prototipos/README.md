# Changuito – Código de los prototipos

> Estos archivos **no son el código de la app**. 

## Pantallas

| Archivo | Pantalla | Ruta sugerida en Next.js |
|---|---|---|
| `Main.dc.html` | 1 · Inicio de sesión (y registro) | `/login`, `/register` |
| `Listas.dc.html` | 2 · Inicio / Mis listas | `/listas` |
| `Lista.dc.html` | 3 · Crear y editar lista + buscador por categorías | `/listas/[id]` |
| `Comparar.dc.html` | 4 · Comparación de precios + 7 · Reportar precio (modal) | `/listas/[id]/comparar` |
| `Mapa.dc.html` | 5 · Mapa de supermercados | `/mapa` |
| `Comercio.dc.html` | 6 · Comercio y reseñas | `/comercios/[id]` |
| `Admin.dc.html` | 8 · Panel de administración (todas las secciones) | `/admin/...` |
| `Nav.dc.html` | Componente de navegación (se reutiliza en todas) | `components/layout/Navbar.tsx` |
| `canvas.json` | Ubicación de cada pantalla en el lienzo | — |

## Cómo leer un archivo `.dc.html`

- Lo que está dentro de `<x-dc> … </x-dc>` es el **HTML de la pantalla**. Los estilos están
  en línea (`style="…"`); en Next.js se traducen a clases de Tailwind.
- `{{nombre}}` es un **dato dinámico** (equivale a `{nombre}` en JSX).
- `<sc-for list="{{items}}" as="item">` es un **bucle** (equivale a `items.map(item => …)`).
- `<sc-if value="{{cond}}">` es un **condicional** (equivale a `{cond && …}`).
- `onClick="{{accion}}"` es un **evento** (igual que en React).
- El bloque `<script type="text/x-dc">` al final tiene la **lógica**: `this.state` y
  `this.setState` funcionan como `useState`, y `renderVals()` prepara los datos que usa el HTML.

## Paleta

| Color | Hex | Uso |
|---|---|---|
| Verde bosque | `#085A2E` | Navegación, botones principales, mejor precio |
| Verde oscuro | `#06401F` | Hover de botones verdes |
| Naranja terracota | `#DD6E3D` | Ahorro y promociones (texto oscuro encima) |
| Naranja texto | `#A9461A` | Alertas, "sin precio", eliminar |
| Crema | `#F0E6DA` | Fondo general |
| Mostaza | `#E7B466` | Etiquetas y diferencias de precio |
| Texto | `#243129` | Texto principal |
| Texto suave | `#56625A` | Texto secundario |
| Bordes | `#DED2C4` | Bordes y separadores |
| Blanco | `#FFFFFF` | Tarjetas |

Tipografías: **Plus Jakarta Sans** (títulos) e **Inter** (texto).
Los precios, comercios, marcas y usuarios son datos ficticios de ejemplo.
