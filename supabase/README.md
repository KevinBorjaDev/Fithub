# Backend (Supabase)

El backend de FitHub **es** Supabase: Postgres + PostgREST + Storage + Auth.
No hay servidor propio ni API intermedia, salvo una Edge Function (`functions/create-user`). La app web y (a futuro) la móvil
hablan directo contra Supabase, y toda la autorización vive en las policies
de RLS que están en `migrations/`.

## Recrear el proyecto desde cero

```bash
npx supabase link --project-ref <PROJECT_REF>
npx supabase db push --remote
npx supabase functions deploy create-user --use-api
```

Eso aplica todas las migraciones: tablas, enums, funciones, las policies de
RLS y los buckets de Storage.

## Lo que NO está en las migraciones

Estos pasos son manuales, en el dashboard de Supabase. Sin ellos el esquema
está completo pero la app no funciona.

### 1. Autenticación

En _Authentication → Providers_:

- **Email**: habilitado. Definir si se exige confirmación de correo.
- **Google** y **Apple**: habilitar y cargar client ID y secret de cada uno.
  Hay que crear las credenciales en Google Cloud Console y en Apple Developer,
  registrando como callback la URL que muestra Supabase
  (`https://<PROJECT_REF>.supabase.co/auth/v1/callback`).

La pantalla de acceso consulta `/auth/v1/settings` al cargar y **habilita los
botones de Google y Apple solo si el proveedor está activo** en este dashboard.
Mientras no lo estén, los botones aparecen deshabilitados con un aviso, en vez
de fallar al pulsarlos. No hay que tocar código al activarlos.

En _Authentication → URL Configuration_:

- **Site URL**: la URL de producción.
- **Redirect URLs**: agregar la de producción y la de desarrollo terminadas en `/**`
  (`https://<dominio>/**` y `http://localhost:3000/**`), para que valga `/reset-password`. Cuando exista la app móvil, también su deep link.

En _Authentication → Emails → SMTP Settings_: configurar un SMTP propio (Resend, Brevo, etc.) antes
de salir a producción. Sin él **no llega el correo de «olvidé mi contraseña»** ni el de confirmación
de registro: el de prueba de Supabase solo envía a miembros de la organización y con un límite muy
bajo.

En _Authentication → Email Templates_: revisar los correos de confirmación y
de recuperación de contraseña (la app tiene una ruta `/reset-password`).

### 2. Primer usuario administrador

El primer admin se crea a mano: registrar el usuario desde la app (queda como paciente, con la
ficha vacía) y luego darle el rol `admin` desde el SQL Editor, que lo pasa al equipo:

```sql
insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where email = 'correo@del-admin.com'
on conflict (user_id) do update set role = excluded.role;
```

A partir de ahí, el admin gestiona el resto de roles desde la app, en
_Admin → Administrar usuarios_ (`/admin-users`).

### 3. Variables de entorno

Copiar `.env.example` a `.env` y completar con los valores de
_Settings → API_. El `.env` está en `.gitignore` y no debe subirse.

### 4. Qué datos se guardan de los usuarios que no son administradores

Conviene revisarlo con el cliente antes de entregar la instancia: incluye **datos de salud**, así que
el consultorio debe informar a sus pacientes y contar con su consentimiento.

**Todos** (equipo y pacientes):

| Dato                             | Dónde                        | Quién lo pone                                  |
| -------------------------------- | ---------------------------- | ---------------------------------------------- |
| Nombre (`full_name`)             | `profiles`                   | El paciente al registrarse; el admin al equipo |
| Correo (`email`)                 | Supabase Auth y `profiles`   | Igual que el nombre                            |
| Contraseña                       | Supabase Auth, solo su hash  | La persona                                     |
| Foto de perfil (`avatar_url`)    | `profiles`, bucket `avatars` | La persona, o su cuenta de Google. Opcional    |
| Estado (`status`)                | `profiles`                   | Automático; lo cambia quien edita pacientes    |
| Fecha de alta y de último cambio | `profiles`                   | Automático                                     |
| Avisos recibidos y si los leyó   | `notifications`              | Automático                                     |

Del **equipo** (asistentes, nutricionistas asociados…) solo se guarda además su rol (`user_roles`).

**Solo pacientes:**

| Dato                                                              | Dónde                                               |
| ----------------------------------------------------------------- | --------------------------------------------------- |
| Fecha de nacimiento, talla, peso, deporte y objetivo              | `patients`                                          |
| Cambios de objetivo, con fecha y autor                            | `patient_goal_history`                              |
| Opciones de deporte y de objetivo                                 | `sports`, `goals`                                   |
| Inicio y fin del programa, próxima consulta                       | `patients`                                          |
| Medidas por fecha: sexo, edad, peso, talla, perímetros y pliegues | `anthropometric_measurements`                       |
| Fotos de progreso y sus comentarios                               | `photo_sessions`, `photos`, bucket `patient-photos` |
| Exámenes, fichas y tratamientos, con sus comentarios              | `documents`, bucket `patient-documents`             |
| Plan nutricional en PDF                                           | `nutrition_plans`, bucket `nutrition-plans`         |
| Rutina, cargas, repeticiones, comentarios e historial de sesiones | `training_*`                                        |
| Respuestas de la encuesta mensual                                 | `monthly_surveys`                                   |

Quién puede ver cada cosa se define en [Roles y permisos](#roles-y-permisos). Al agregar una columna
o tabla con datos de usuarios, actualizar estas tablas.

## Storage

Ocho buckets, todos **privados**. El acceso se resuelve con signed URLs
(`createSignedUrl`) más las policies sobre `storage.objects`.

| Bucket                   | Contenido                                | Límite |
| ------------------------ | ---------------------------------------- | ------ |
| `patient-photos`         | Fotos de progreso (4 ángulos por sesión) | 10 MB  |
| `photo-reference`        | Imágenes de referencia de poses          | 10 MB  |
| `measurement-references` | Referencias de medición                  | 10 MB  |
| `nutri-profile`          | Fotos del perfil del nutricionista       | 10 MB  |
| `avatars`                | Avatares de usuario                      | 5 MB   |
| `patient-documents`      | Exámenes de laboratorio, fichas          | 25 MB  |
| `nutrition-plans`        | Planes nutricionales                     | 25 MB  |
| `program-resources`      | Material del programa                    | 50 MB  |

No pasarlos a públicos: contienen fotos de pacientes y estudios médicos.

## Pacientes y equipo

Migración `20261219220000_patients_table.sql`. Toda cuenta tiene su fila en `profiles` (nombre,
correo, foto y estado) y además es **de un paciente o del equipo**, nunca de los dos:

| Cuenta   | La identifica          | Cómo se crea                        |
| -------- | ---------------------- | ----------------------------------- |
| Paciente | Su ficha en `patients` | Al registrarse desde la app         |
| Equipo   | Su rol en `user_roles` | El admin, en _Administrar usuarios_ |

- Toda cuenta nace como paciente. Al asignarle un rol, un trigger borra su ficha vacía. Si la ficha
  ya tiene datos, rechaza el rol: esa persona necesita otra cuenta, con otro correo.
- `patients.view` y `patients.edit` solo alcanzan a los perfiles de pacientes. Los del equipo los ve
  y edita únicamente el admin.
- Nadie crea ni borra fichas desde la app. El paciente puede editar la suya, salvo las fechas del
  programa y la próxima consulta.
- Un dato nuevo del paciente va en `patients`; uno que tenga toda cuenta, en `profiles`.

### Deportes y objetivos (catálogos)

Migraciones `20261220160000_patient_goals.sql` y `20261220170000_catalogs.sql`. `patients.sport` y
`patients.goal` apuntan a los catálogos `sports` y `goals` (clave, nombre y descripción; los
objetivos además tienen orden). Un paciente tiene un deporte y un objetivo, o ninguno.

- Se administran en _Catálogos_ (`/admin-catalogs`), con la funcionalidad `catalogs`: `catalogs.edit`
  para crear y editar, `catalogs.delete` para eliminar. Todo usuario con sesión los lee.
- La clave la genera la BD a partir del nombre («Básquet 3x3» → `basquet_3x3`) y no cambia al
  renombrar. No puede haber dos opciones con el mismo nombre.
- Una opción que use algún paciente, o que figure en el historial de objetivos, no se puede borrar.
- Cada cambio de objetivo queda en `patient_goal_history`, que escribe un trigger y desde la app es
  de solo lectura (el paciente ve el suyo; el equipo, con `patients.view`).

## Roles y permisos

Los roles son solo del equipo.

RBAC: **usuario → un rol → permisos**, y cada permiso es una **funcionalidad × acción**
(`training.edit`). Migraciones `20261208210000_roles_permissions.sql`,
`20261216224500_single_role_per_user.sql`, `20261216233000_rbac_features.sql` y
`20261217040000_custom_features.sql`.

| Tabla              | Qué guarda                                                                |
| ------------------ | ------------------------------------------------------------------------- |
| `features`         | Funcionalidades: las de sistema (`training`, …) y las que crea el admin.  |
| `permissions`      | Las acciones que existen en cada funcionalidad: `view`, `edit`, `delete`. |
| `roles`            | Roles del equipo. `admin` es de sistema; el admin crea los demás.         |
| `role_permissions` | Qué permisos incluye cada rol.                                            |
| `user_roles`       | Qué rol tiene cada usuario (uno solo: `UNIQUE (user_id)`).                |

- Las políticas RLS preguntan `has_permission(auth.uid(), 'x.y')`, nunca por un rol.
- `x.edit` incluye crear y subir. `x.delete` es independiente de `x.edit`. Cualquiera de las
  dos incluye `x.view`.
- `patients` no tiene `delete` (la app no borra pacientes) y `surveys` solo tiene `view`.
  `library` y `site` no tienen `view`: los ve cualquier usuario con sesión.
- `admin` tiene todos los permisos sin asignárselos y es el **único** que gestiona usuarios y
  roles (no es un permiso asignable, para que nadie pueda escalar sus propios privilegios).
- Cada usuario del equipo tiene **un solo rol**. Asignar otro reemplaza al anterior.
- Lo que cada paciente ve y gestiona de sí mismo lo dan las políticas de dueño
  (`auth.uid() = user_id`), no los roles.
- **Archivos:** reemplazar uno borra el anterior. Por eso `x.edit` puede borrar de Storage los
  archivos que ya no usa ninguna fila; borrar uno en uso pide `x.delete`. Al reemplazar, primero
  se actualiza la fila y después se borra el archivo viejo.
- El frontend lee los permisos efectivos con `my_permissions()` y decide con `can(...)`.

**Agregar una funcionalidad:** el admin la crea en _Administrar usuarios → Funcionalidades_ y le
da acceso en _Roles_. Eso solo define quién podrá usarla: aparece como "Módulo sin desarrollar"
hasta que el código la use. Para desarrollarla:

1. Una migración con las tablas del módulo, cuyas políticas pregunten
   `has_permission(auth.uid(), '<clave>.<acción>')`. Si debe existir en todos los clientes, la
   misma migración la inserta en `features` (con `is_system = true`) y en `permissions`, con
   `ON CONFLICT` por si el admin ya la había creado.
2. Agregar sus claves a `src/features/auth/permissions.ts` y usar `can(...)` en las pantallas.

### Estados de usuario

Cada perfil tiene un estado (`profiles.status` → `user_statuses`). Migración
`20261217050000_user_statuses.sql`, que reemplaza a `is_active`.

| Estado     | ¿Accede? | Cuándo                                          |
| ---------- | -------- | ----------------------------------------------- |
| `pending`  | No       | Creado por el admin, con contraseña provisional |
| `active`   | Sí       | Paciente registrado, o quien ya puso la suya    |
| `inactive` | No       | Alguien con `patients.edit` le quitó el acceso  |

- `has_permission()` exige un estado con `allows_access`: el equipo inactivo o pendiente no tiene
  permisos tampoco en la API.
- La persona solo puede pasar su cuenta de `pending` a `active`. `pending` solo lo pone el
  servidor. Un administrador no puede quedar sin acceso: antes hay que cambiarle el rol.
- **Agregar un estado:** una migración que inserte la fila. La app lee el nombre y el acceso de la
  tabla.
- **Límite:** un paciente inactivo queda bloqueado en la pantalla, pero las políticas de dueño aún
  le dejan leer sus propios datos por la API.

### Crear usuarios del equipo

El admin los crea en _Administrar usuarios → Usuarios → Crear usuario_ y recibe una contraseña
provisional para entregársela a la persona. No se envía ningún correo. Los pacientes se registran
solos.

- Lo hace la Edge Function `create-user`, porque crear cuentas ajenas necesita la clave de
  servicio. Comprueba que quien llama sea `admin` y que el rol exista. Si algo falla a
  medias, borra la cuenta nueva.
- La cuenta queda `pending`, sin permisos, hasta que la persona entra y cambia la contraseña en
  `/activate-account`. La app la lleva siempre ahí.
- La contraseña provisional se muestra una sola vez. Mientras la cuenta siga pendiente, el botón
  **Nueva contraseña** genera otra.
- **Editar** cambia el nombre y el correo, también con `create-user`: el correo hay que
  actualizarlo en Auth (con él se inicia sesión) y en `profiles`. No vale para pacientes.

## Notas de operación

- **Free tier**: los proyectos se pausan tras ~7 días de inactividad y hay que
  reactivarlos a mano desde el dashboard. No incluye backups automáticos.
  El límite de 1 GB de Storage es el que esta app va a tocar primero.
- **Transferencia de propiedad**: se hace de organización a organización desde
  _Settings → General → Transfer project_. Conviene que el proyecto viva en una
  organización dedicada a FitHub para que el traspaso sea limpio.
- **Backup completo**: `pg_dump` sobre la cadena de conexión de
  _Settings → Database_. Los archivos de Storage se respaldan aparte: un dump
  de Postgres no incluye binarios.
