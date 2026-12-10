# Changuito · Frontend

Comparador de precios de supermercados de Corrientes. Permite armar listas de compras,
compararlas entre sucursales, ver comercios en un mapa, dejar reseñas y reportar precios.

Proyecto final integrador · Bootcamp 2026.

## Tecnologías

- [Next.js](https://nextjs.org) (App Router) + TypeScript
- Tailwind CSS
- Backend: [Changuito-Backend](https://github.com/FabianGQuintana/Changuito-Backend) (ASP.NET Core + PostgreSQL)

## Requisitos

- Node.js 20.9 o superior
- La API de Changuito corriendo (local o deployada)

## Instalación

```bash
git clone https://github.com/KaibaBenja/Changuito-Frontend.git
cd Changuito-Frontend
npm install
```

## Variables de entorno

Copiá `.env.example` a un archivo nuevo llamado `.env.local` y completá los valores:

| Variable | Descripción | Ejemplo |
|---|---|---|
| `API_URL` | URL base de la API de Changuito, sin `/api` al final | `http://localhost:5012` |

`.env.local` no se sube al repositorio.

## Ejecutar

```bash
npm run dev     # desarrollo en http://localhost:3000
npm run build   # build de producción
npm run start   # servir el build
```

## Estructura

```
app/            rutas (App Router)
components/     componentes reutilizables
lib/            acceso a la API y utilidades
types/          tipos de datos
docs/           documentación y prototipos de pantallas
```

## Flujo de trabajo con Git

- `main`: versión estable para entregar.
- `development`: integración del trabajo del equipo.
- `feature/<nombre>`: una rama por tarea, creada desde `development`. Se une con un Pull Request hacia `development`.

Los mensajes de commit van en español con prefijo: `feat(listas): agrega buscador`.

## Equipo

- Fabian Gustavo Quintana (Líder)
- Karen Silvina Rios
- Benjamin Delfor Sanchez Morales
- Juan Ignacio Kruchowski