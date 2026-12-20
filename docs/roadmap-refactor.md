# Roadmap del refactor: sacar FitHub de Lovable

> **Estado (2026-12-08):** fases 0 a 7 completas. **Sigue la fase 8.**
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

### Fase 7 — Consistencia de UI y estados ✅

- [x] **Errores de carga visibles.** Antes ninguna pantalla leía `isError`: una consulta
      fallida se veía como "Aún no hay datos". Ahora la consulta principal de cada pantalla
      muestra `<QueryErrorState>` con el mensaje y un botón "Reintentar"
      (`src/components/query-states.tsx`). Cubre admin, documentos, mediciones, fotos, plan,
      entrenamiento (plan, rutina y reporte), programa (3 secciones), encuesta, encuestas
      del admin y perfil del nutricionista.
- [x] `<LoadingState>` común en lugar de cuatro variantes del mismo spinner, con
      `role="status"` para lectores de pantalla.
- [x] Red de seguridad global en el `QueryClient` (`src/router.tsx`): una mutación sin
      `onError` propio muestra un toast (antes, p. ej., borrar un día de entrenamiento
      fallaba en silencio), y una consulta que falla al refrescar con datos ya en pantalla
      avisa con un toast.
- [x] **Bug de avatares corregido:** `ProfileAvatar` y `useAvatarUrl`
      (`src/features/profiles/`) firman las rutas del bucket `avatars`. Se usa en admin,
      calendario de consultas, encuestas del admin y dashboard.
- [x] Validación con zod (`src/lib/validation.ts`): los enlaces de recursos y videos
      deben ser http(s) (antes se guardaba cualquier texto, incluso `javascript:`, que luego
      se abría con `window.open`), y los datos del paciente tienen rangos (talla 50–250 cm,
      peso 20–300 kg, nacimiento no futuro, término ≥ inicio) en
      `src/features/admin/patient-schema.ts`.
- [x] Accesibilidad: nombre accesible en ~60 campos y 9 botones que solo tenían icono;
      `Field` del diálogo del paciente envuelve el control en `<label>`.
- Pendiente:
  - Contraste de colores: no se midió. Revisar con las DevTools (Lighthouse) al tocar
    estilos.
  - Si falla crear la encuesta mensual, la pantalla se queda en "Preparando encuesta…"
    (hay toast, pero no botón de reintento).
  - Los `if (loading)` de guardia de sesión en algunas páginas siguen con su spinner
    propio.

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

### Fase 10 — Instancia por cliente

La app se venderá a otros nutricionistas con **una instancia de Supabase y un despliegue
por cliente** (no multi-tenant: el esquema sigue siendo de un solo consultorio). Lo que se
reutiliza es el diseño. Esta fase hace que una instancia nueva salga lista sin tocar código.

**Roles y permisos configurables** — implementado el 2026-12-08 y migración aplicada en
Supabase; los tipos generados coinciden con los del código. Falta probarlo en el navegador.

- [x] Catálogo fijo de 15 permisos (migración) y roles creados por el admin desde la app
      (`permissions`, `roles`, `role_permissions`); `user_roles.role` pasa del enum a una
      referencia a `roles`. Detalle en `supabase/README.md` → "Roles y permisos".
- [x] Las 93 políticas y 7 funciones que preguntaban "¿es admin?" ahora piden el permiso
      del módulo (`has_permission`). Probado sobre un Postgres en memoria (PGlite) con las
      31 migraciones: 36 casos de RLS (asistente con permisos parciales, sin escalada de
      privilegios, pacientes aislados, admin no puede quitarse su rol).
- [x] CRUD de roles, matriz de permisos y gestión de usuarios (rol y acceso) en
      `/admin-users` (solo admin). Es la primera card del panel de administración.
- [x] El frontend decide con `can("permiso")`: "ver" habilita elegir pacientes y "gestionar"
      la edición. La prop `isAdmin` de los componentes pasó a `canManage`.
- [x] Un solo rol por usuario (2026-12-16): asignar un rol reemplaza al anterior.
- [x] RBAC por funcionalidad (2026-12-17): "gestionar" se separa en "editar" y "eliminar", y las
      funcionalidades pasan a la tabla `features`. 395 casos de RLS probados en PGlite. Sin
      permiso de editar, mediciones y entrenamiento de otros quedan en solo lectura.
- [x] Migraciones `20261216224500_single_role_per_user.sql` y `20261216233000_rbac_features.sql`
      aplicadas en Supabase.
- [x] Pestaña Funcionalidades en `/admin-users` (2026-12-17): el admin crea, edita y borra las
      suyas, y les da acceso en cada rol.
- [x] Crear usuarios del equipo desde `/admin-users` (2026-12-17) con la Edge Function
      `create-user`: el admin recibe una contraseña provisional y la persona la cambia al entrar.
      Se descartó la invitación por correo porque exige configurar un SMTP.
- [x] Editar nombre y correo de los usuarios del equipo, con la misma función.
- [x] Función `create-user` desplegada y `20261217040000_custom_features.sql` aplicada. El script de
      alta de instancias también debe desplegar la función.
- [ ] Probar en el navegador: crear un usuario, entrar con la contraseña provisional y cambiarla;
      editar nombre y correo; tabla de roles, ventana de accesos y funcionalidades.
- [x] Administrar pacientes en su propia pantalla, `/admin-patients` (2026-12-19), con su card en el
      panel junto a la de usuarios. El panel conserva la agenda de consultas. De paso se corrige
      la hora de «Próxima consulta», que se mostraba en UTC al editar.
- [x] Pacientes y equipo separados (2026-12-19): la ficha pasa de `profiles` a la tabla `patients`,
      desaparece el rol `patient` y los permisos de pacientes ya no alcanzan al equipo. Con esto el
      panel, la agenda, las encuestas y los selectores muestran solo pacientes. 30 casos probados
      en PGlite. Detalle en `supabase/README.md` → "Pacientes y equipo".
- [x] `20261219220000_patients_table.sql` aplicada; los tipos generados coinciden con los del repo.
- [x] Objetivos del paciente como catálogo (2026-12-20): `goals` con 7 objetivos (nombre y
      descripción) e historial de cambios en `patient_goal_history`. Los textos libres anteriores se
      vaciaron. 30 casos probados en PGlite. Migración `20261220160000_patient_goals.sql`.
- [x] `20261220160000_patient_goals.sql` aplicada; los tipos generados coinciden con los del repo.
- [x] Catálogos editables (2026-12-20): deportes (`sports`, 18 sembrados) y objetivos se administran en
      `/admin-catalogs` con la funcionalidad `catalogs` (editar / eliminar). Los deportes en texto libre
      se vaciaron. Una opción en uso no se puede borrar. 54 casos probados en PGlite. Migración
      `20261220170000_catalogs.sql`.
- [x] `20261220170000_catalogs.sql` aplicada; los tipos generados coinciden con los del repo.
- [ ] Volver a desplegar `create-user` y probar en el navegador guardar una ficha, cambiar un estado
      y entrar como asistente y como paciente.
- [ ] Antes de producción: SMTP propio. Sin él no funciona «olvidé mi contraseña».
- [ ] Antes de producción: consentimiento para tratar datos de salud al registrarse
      (`supabase/README.md`, paso 4).
- [x] Estados de usuario (2026-12-17): la tabla `user_statuses` reemplaza a `is_active`. El equipo
      sin acceso pierde sus permisos también en la BD. De paso se arreglan los recordatorios
      diarios, que fallaban desde la migración de roles (usaban el tipo `app_role`, ya borrado).
- [x] `20261217050000_user_statuses.sql` aplicada; desactivar y reactivar, probado en el navegador.
- [ ] Comprobar que llegan los recordatorios diarios (7:00 y 16:00).
- [ ] Bloquear también en la BD a los pacientes inactivos (hoy solo en la pantalla): afecta a las
      políticas de dueño de todas las tablas con datos de pacientes.

**Marca configurable**

- [ ] Sacar a configuración la marca del nutricionista, hoy fija en ~23 archivos (44
      menciones de "Lic. Diego Rivera" y su logo): títulos, PDFs, pantalla de carga,
      login, `index.html`, `manifest.webmanifest`.
- [ ] La migración `20260825184147_…` siembra el `nutri_profile` con datos reales: una
      instancia nueva debe arrancar con un perfil genérico.

**Base de datos desde cero** — se hace **al final**, cuando el esquema esté estable
(decisión del 2026-12-08). Mientras tanto, cada cambio de BD es una migración normal.

Hoy una instancia nueva se crea aplicando las 31 migraciones con `supabase db push`, que
arrastran historia que un cliente nuevo no necesita (nombres UUID de Lovable, políticas que
se crean y luego se borran) y siembran el perfil real del nutricionista actual.

- [ ] **Baseline:** consolidar las migraciones en una sola
      (`supabase/migrations/<fecha>_baseline.sql`) con el esquema final limpio: tablas,
      funciones, triggers, RLS, buckets y políticas de Storage, roles y permisos. Se genera
      aplicando todo sobre un Postgres en memoria y volcando el resultado, y se verifica con
      las pruebas de RLS. Las migraciones posteriores van encima del baseline, igual para
      todos los clientes.
- [ ] **Seed genérico** (`supabase/seed.sql`): perfil del nutricionista vacío, nombres de
      módulos por defecto. Nada de datos de un cliente concreto.
- [ ] **Configuración de Auth versionada** en `supabase/config.toml` y aplicada con
      `supabase config push`: mínimo de contraseña 8, cambio de contraseña con
      reautenticación, confirmación de correo, Site URL y Redirect URLs, SMTP.
- [ ] **Script de alta** (`npm run instance:setup`): enlaza el proyecto, aplica baseline +
      migraciones + seed, sube la configuración de Auth y crea el primer admin (usuario +
      rol `admin`) con la API de administración. Idempotente: se puede volver a correr.
- [ ] La instancia actual (en desarrollo, sin datos reales) se recrea desde el baseline,
      o se marca el baseline como aplicado con `supabase migration repair`.

**Alta de un cliente**

- [ ] Procedimiento documentado en `supabase/README.md`: crear proyecto →
      `npm run instance:setup` → variables de marca → desplegar.

## Fuera de alcance

- **Renombrar las migraciones** heredadas de Lovable una por una: rompe el historial de
  `supabase db push`. Se resuelve de otra forma con el baseline de la fase 10.
- **La app móvil**: consume Supabase por su cuenta; nada de este refactor la bloquea.
