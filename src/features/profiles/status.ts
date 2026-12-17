// Estados que el código necesita conocer por su clave. El resto del catálogo (nombres, si dan
// acceso) se lee de la tabla `user_statuses`.
export const ACTIVE_STATUS = "active";
/** Creado por el admin y aún con contraseña provisional: solo lo pone el servidor. */
export const PENDING_STATUS = "pending";
