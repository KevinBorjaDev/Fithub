# Roadmap del refactor: sacar FitHub de Lovable

> **Estado (2026-12-08):** fases 0 a 6 completas. **Sigue la fase 7.**
> Actualizar esta línea y las casillas de cada fase al cerrarla.

FitHub se generó con Lovable y el proyecto se dio de baja en esa plataforma. Todo
lo que dependa de ella es deuda con fecha de vencimiento. Este roadmap ordena el
trabajo para cortar esa dependencia primero y después limpiar el frontend.

> **Nota sobre este documento:** el roadmap original vivía fuera del repo y se
> perdió. Esta versión se reconstruyó el 2026-12-08 a partir del historial de git,
> del estado del código y de las decisiones guardadas. Las fases 0–3 reflejan
> trabajo real; las fases 4–9 son la propuesta reconstruida y se pueden ajustar.

## Decisiones de enfoque

- **La web solo consume Supabase.** No hay servidor propio ni capa compartida con
  la futura app móvil; esa app hablará con Supabase por su cuenta. La autorización
  vive en las policies de RLS (`supabase/migrations/`).
- **SPA pura**, sin SSR.
- **Sin tests.** La verificación es manual, más `npm run check`
  (`tsc --noEmit` + `eslint`) y `npm run build`.
- **Refactor incremental.** El alcance es todo el proyecto, pero una fase a la vez.
  La app debe seguir funcionando al cerrar cada una.
- **El dueño del repo hace los commits.** Al terminar cada fase: verificar, reportar y
  parar para revisión.

## Fases

### Fase 0 — Backend propio en Supabase ✅

- Base de datos en un proyecto propio de Supabase (`rhismvrdzsvnuveihwpw`).
- Migraciones completas (tablas, enums, funciones, RLS) y buckets de Storage como
  migración (`20260826210000_create_storage_buckets.sql`).
- `supabase/README.md`: cómo recrear el proyecto y los pasos manuales del dashboard.

### Fase 1 — Assets fuera del CDN de Lovable ✅

- Los punteros `*.asset.json` se sustituyeron por binarios en `public/`
  (`src/lib/assets.ts`).

### Fase 2 — Auth nativa y SPA pura ✅

- Se eliminaron `src/integrations/lovable`, el SSR (`server.ts`, `start.ts`,
  `client.server.ts`, middlewares de auth) y el reporte de errores de Lovable.
- La entrada es `src/main.tsx` + `index.html`.
- OAuth nativo de Supabase (`src/integrations/supabase/oauth.ts`) con Google y Apple.
  Los botones se habilitan solos según `/auth/v1/settings`. **Pendiente fuera del
  código:** activar los proveedores en el dashboard.
- Mejoras en inicio de sesión, recuperación de cuenta y registro.

### Fase 3 — Red de seguridad y código muerto ✅

- [x] Scripts `typecheck` y `check` en `package.json`.
- [x] Borrados 21 componentes de `src/components/ui` sin uso y sus dependencias
      (`react-hook-form`, `cmdk`, `vaul`, `embla-carousel-react`, `input-otp`,
      `react-resizable-panels`, varios `@radix-ui/*`).
- [x] Eliminado `ExerciseCard` (~500 líneas muertas) de `training.tsx` y props sin uso.

- [x] `npm run check` en verde (0 errores, 0 warnings) y `prettier --check .` limpio.
- [x] Quitados los `(supabase as any)`: los tipos ya cubrían esas tablas. Tipados los
      `any` restantes en `measurements`.
- [x] Dependencias de hooks corregidas. Los `useEffect` que reseteaban estado al cambiar
      de id se eliminaron porque esos componentes ya se montan con `key={id}`.
- [x] `noUnusedLocals` / `noUnusedParameters` activados y la regla
      `@typescript-eslint/no-unused-vars` encendida (ignora nombres con `_`).
- [x] Borrados más restos sin uso: `checkbox`, `skeleton`, `table`, `tooltip`,
      `use-mobile`, `SaveIndicator` y sus dependencias de Radix.
- [x] Restos de plantilla: `name` del paquete → `fithub`, fuera la regla `server-only`,
      `src/routes/README.md` reescrito, `.gitignore`/`.prettierignore` sin entradas de
      Lovable, Cloudflare ni Vinxi.

### Fase 4 — Tipos alineados con la base de datos ✅

- [x] `npm run gen:types` regenera `src/integrations/supabase/types.ts` desde el proyecto
      (usa la CLI de Supabase, ahora en `devDependencies`; requiere `npx supabase login`
      una vez por máquina). El archivo no se edita a mano.
- [x] Los ~20 tipos de filas escritos a mano se derivan de `Tables<"...">`,
      `Pick<Tables<...>>` y `Enums<"...">`. Solo se sobrescriben columnas `text`/`Json`
      que la app acota a uniones (`Resource`, `SocialVideo`, `SurveyRow`, `NutriProfile`).
- [x] Sin casts `as Tipo[]` donde la inferencia de supabase-js ya da el tipo correcto, así
      que un `select` que no cuadre con el esquema ahora falla en `tsc`.
- [x] Cero `any` en el código propio: `doc.lastAutoTable` de jspdf-autotable pasa por
      `lastTableEndY()` (`src/lib/pdf.ts`) y el payload de realtime de notificaciones va
      tipado.
- Nota: la columna `s_supraileac` ya no aparece en los tipos. Su migración la omite a
  propósito y el código no la usaba.

### Fase 5 — Capa de datos ✅

Antes cada ruta llamaba a `supabase.from(...)` directamente (`program` tenía 21 llamadas
y `photos`, 13) y las query keys eran strings sueltos repetidos (`profiles` se pedía con
9 keys distintas).

- [x] Un dominio por carpeta en `src/features/<dominio>/`: `api.ts` (funciones async
      tipadas sobre el cliente, que lanzan el error de Supabase) y `queries.ts` (fábrica
      de query keys y hooks `useQuery`). Dominios: `auth`, `profiles`, `notifications`,
      `nutri`, `surveys`, `documents`, `nutrition-plans`, `measurements`, `photos`,
      `program`, `training`, `modules`.
- [x] **Regla:** ninguna ruta ni componente importa `@/integrations/supabase/client` ni
      escribe una query key a mano. Se comprueba con
      `grep -rln "integrations/supabase/client" src | grep -v "src/features\|src/integrations"`.
- [x] `profiles` unificado en `list` y `detail(id)`: editar un paciente en admin refresca
      también plan, entrenamiento, mediciones y el layout.
- [x] Storage centralizado en `src/integrations/supabase/storage.ts`: buckets tipados,
      `uploadFile`, `removeFiles` (best-effort), `createSignedUrl` y los hooks
      `useSignedUrl`/`useSignedUrls`, que sustituyen los `useEffect` que firmaban URLs.
- [x] Al borrar, primero la fila y después el archivo: un fallo ya no deja filas que
      apuntan a archivos inexistentes.
- [x] `errorMessage()` en `src/lib/errors.ts` para los toasts de error.
- Los `useMutation` siguen en los componentes (llevan toasts y estado de UI); se mudan
  con ellos en la fase 6.

### Fase 6 — Partir las rutas gigantes ✅

Antes: `training` (~1900 líneas), `program` (~1800), `measurements` (~1300) y otras seis
rutas de 270 a 780 líneas.

- [x] Las 11 rutas autenticadas quedaron en 9–24 líneas: solo `createFileRoute`, `head`,
      `validateSearch` y el `component`, importado de `src/features/<dominio>/components/`.
      La convención está en `src/routes/README.md`.
- [x] Mudanza sin cambios de lógica, hecha con una herramienta sobre el compilador de
      TypeScript que movió declaraciones completas y generó los imports.
- [x] `Route.useSearch()` dentro de componentes pasó a `getRouteApi(...)` (sin imports
      circulares con el archivo de ruta).
- [x] Constantes y cálculos fuera de los componentes (`training/constants.ts`,
      `measurements/calculations.ts`, `surveys/sections.ts`, `nutri/sections.ts`,
      `modules/modules.ts`, …). Dominio nuevo `admin` para el panel de pacientes.
- [x] Utilidades duplicadas unificadas en `src/lib`: `dates.ts` (`formatDateShort`,
      `formatDateLong`, `todayInLima`), `format.ts` (`formatFileSize`) y
      `pdf.ts` (`fetchImageAsDataUrl`). `calcBMI` sigue duplicado a propósito: una
      versión devuelve texto y la otra número.
- [x] Code splitting intacto: un chunk por pantalla. JS de carga inicial: 575 kB
      (166 kB gzip), antes 582 kB (170 kB).
- Pendiente para cuando se toque cada módulo: `admin-nutri-page.tsx` (~600 líneas) y
  `session-report.tsx` (~600) siguen siendo un solo componente grande; partirlos ya es
  rediseño, no mudanza. `CategoryTitle` y `MaterialCategoryTitle` (program) son casi
  iguales y se pueden unificar.

### Fase 7 — Consistencia de UI y estados

- Estados de carga, vacío y error homogéneos en todas las pantallas.
- Validación de formularios con `zod` (ya instalado) donde hoy se valida a mano.
- Revisar accesibilidad básica (labels, foco en diálogos, contraste).
- Errores de mutaciones: hoy cada componente muestra su toast; evaluar un `onError`
  global en el `MutationCache` para los que no lo definen.
- **Bug conocido:** en `admin` y `admin-surveys` el avatar usa `avatar_url` directo como
  `src`. Cuando es una ruta del bucket `avatars` (fotos subidas por el paciente) la imagen
  no carga y solo se ven las iniciales. Hay que firmarla con `useSignedUrl`, como en el
  dashboard.

### Fase 8 — Rendimiento

- Verificar que `autoCodeSplitting` separa bien las rutas y medir el bundle
  (`vite build` + visualizador).
- Carga diferida de las librerías pesadas que solo usan algunas pantallas (`jspdf`,
  `jspdf-autotable`, `recharts`).
- Optimizar imágenes de `public/` y `src/assets/`.

### Fase 9 — Despliegue y documentación

- Elegir hosting para la SPA (con rewrite de todas las rutas a `index.html`) y
  dominio propio.
- Sustituir `SITE_URL` (`src/lib/site.ts`), `public/robots.txt` y `public/sitemap.xml`,
  que aún apuntan a `my-fit-coach-53.lovable.app`, y registrar el nuevo dominio en las
  Redirect URLs de Supabase Auth.
- CI que corra `npm run check` y `npm run build` en cada PR.
- `readme.md` real: stack, cómo levantar el proyecto, variables de entorno
  (`.env.example`) y enlace a `supabase/README.md` y a este roadmap.

## Fuera de alcance

- **Renombrar las migraciones** con nombres UUID heredados de Lovable: ya están
  aplicadas y cambiarles el nombre rompe el historial de `supabase db push`.
- **La app móvil**: consume Supabase por su cuenta; nada de este refactor la bloquea.
