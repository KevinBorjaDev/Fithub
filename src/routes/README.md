# Rutas

La app es una SPA con **TanStack Router** y rutas basadas en archivos. Cada `.tsx` de
esta carpeta define una ruta; el plugin de Vite genera `src/routeTree.gen.ts` a partir
de ellos (no se edita a mano).

## Convenciones

| Archivo                        | URL                                                    |
| ------------------------------ | ------------------------------------------------------ |
| `index.tsx`                    | `/`                                                    |
| `auth.tsx`                     | `/auth`                                                |
| `users/$id.tsx`                | `/users/:id` (segmento dinámico, `$` sin llaves)       |
| `_layout.tsx`                  | ruta de layout sin URL propia (renderiza `<Outlet />`) |
| `_authenticated.dashboard.tsx` | `/dashboard`, dentro del layout `_authenticated`       |
| `__root.tsx`                   | shell de la app; envuelve todas las páginas            |

`_authenticated.tsx` es el layout que exige sesión: todas las rutas
`_authenticated.*.tsx` quedan protegidas por él.

## Qué va en un archivo de ruta

Solo la declaración de la ruta: `createFileRoute`, `head`, `validateSearch` y el
`component`, que se importa de `src/features/<dominio>/components/`. La pantalla y sus
datos viven en el dominio:

```
src/features/<dominio>/
  api.ts          funciones async sobre Supabase
  queries.ts      query keys y hooks de TanStack Query
  components/     la página y sus piezas
```

Dentro de un componente, los parámetros de la ruta se leen con
`getRouteApi("/_authenticated/…")` en vez de importar `Route`, para no crear un import
circular con el archivo de ruta.
