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
