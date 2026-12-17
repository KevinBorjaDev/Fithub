import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Loader2, Save } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ACTIONS, type Action } from "@/features/roles/actions";
import { setRolePermissions, type Feature, type Role } from "@/features/roles/api";
import { roleKeys } from "@/features/roles/queries";
import { errorMessage } from "@/lib/errors";

/** El permiso de una acción en una funcionalidad, o `null` si esa acción no existe en ella. */
function permissionOf(feature: Feature, action: Action) {
  return feature.permissions.find((p) => p.action === action) ?? null;
}

/**
 * Matriz funcionalidad × acción de un rol personalizado. "Editar" y "Eliminar" incluyen
 * "Ver" (así lo resuelve la BD), por eso con cualquiera de las dos la casilla Ver queda
 * marcada y bloqueada.
 */
export function RolePermissionsEditor({
  role,
  features,
  onClose,
}: {
  role: Role;
  features: Feature[];
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<Set<string>>(() => new Set(role.permissions));

  const dirty =
    selected.size !== role.permissions.length || role.permissions.some((p) => !selected.has(p));

  const has = (feature: Feature, action: Action) => {
    const permission = permissionOf(feature, action);
    return !!permission && selected.has(permission.key);
  };
  const viewImplied = (feature: Feature) => has(feature, "edit") || has(feature, "delete");
  const canSee = (feature: Feature) => has(feature, "view") || viewImplied(feature);

  const toggle = (feature: Feature, permission: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      // Ver se guarda junto a Editar y Eliminar: al quitarlas, el rol conserva la lectura.
      const view = permissionOf(feature, "view");
      if (view) next.add(view.key);
      if (on) next.add(permission);
      else next.delete(permission);
      return next;
    });

  const save = useMutation({
    mutationFn: () => setRolePermissions(role, [...selected]),
    onSuccess: () => {
      toast.success(`Permisos de «${role.name}» guardados`);
      qc.invalidateQueries({ queryKey: roleKeys.list() });
      onClose();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  // Las de sistema con permiso "Ver" son datos de pacientes (el resto lo ven todos).
  // Para usarlas hace falta además la lista de pacientes: sin ella no hay a quién elegir.
  const patients = features.find((f) => f.key === "patients");
  const missingPatientsView =
    !!patients &&
    !canSee(patients) &&
    features.some((f) => f.is_system && f !== patients && !!permissionOf(f, "view") && canSee(f));

  return (
    <div className="space-y-3">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs uppercase tracking-wider text-muted-foreground">
            <th className="py-1 text-left font-medium">Funcionalidad</th>
            {ACTIONS.map((a) => (
              <th key={a.key} className="w-16 py-1 text-center font-medium sm:w-20">
                {a.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {features.map((feature) => (
            <tr key={feature.key} className="border-t border-border/60">
              <td className="py-2 pr-2" title={feature.description}>
                {feature.name}
              </td>
              {ACTIONS.map((action) => {
                const permission = permissionOf(feature, action.key);
                const locked = action.key === "view" && viewImplied(feature);
                return (
                  <td key={action.key} className="py-2 text-center">
                    {permission ? (
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-primary"
                        aria-label={`${feature.name}: ${action.label.toLowerCase()}`}
                        title={permission.description}
                        checked={locked || selected.has(permission.key)}
                        disabled={locked}
                        onChange={(e) => toggle(feature, permission.key, e.target.checked)}
                      />
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        {action.key === "view" && feature.is_system ? "Todos" : "—"}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-muted-foreground">
        «Editar» incluye crear y subir. «Todos» significa que cualquier usuario puede verlo.
      </p>

      {missingPatientsView && (
        <p className="flex items-start gap-2 rounded-md bg-amber-500/10 p-2 text-xs text-amber-700 dark:text-amber-400">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          Este rol trabaja con datos de pacientes pero no puede ver la lista de pacientes: marca
          «Pacientes: ver» para que pueda elegir a quién atender.
        </p>
      )}

      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={onClose} disabled={save.isPending}>
          Cancelar
        </Button>
        <Button size="sm" onClick={() => save.mutate()} disabled={!dirty || save.isPending}>
          {save.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <Save className="h-4 w-4" aria-hidden />
          )}
          Guardar accesos
        </Button>
      </div>
    </div>
  );
}
