import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ADMIN_ROLE } from "@/features/auth/permissions";
import { deleteRole, type Feature, type Role } from "@/features/roles/api";
import { RoleFormDialog } from "@/features/roles/components/role-form-dialog";
import { RolePermissionsDialog } from "@/features/roles/components/role-permissions-dialog";
import { roleKeys } from "@/features/roles/queries";
import { errorMessage } from "@/lib/errors";

/** Resumen de las funcionalidades a las que llega un rol. */
function accessSummary(role: Role, features: Feature[]): string {
  if (role.key === ADMIN_ROLE) return "Todas las funcionalidades";
  if (role.is_system) return "Solo su propia información";
  const names = features
    .filter((f) => f.permissions.some((p) => role.permissions.includes(p.key)))
    .map((f) => f.name);
  if (names.length === 0) return "Sin accesos";
  const shown = names.slice(0, 3).join(", ");
  return names.length > 3 ? `${shown} y ${names.length - 3} más` : shown;
}

/** Tabla de roles. Los accesos de cada uno se editan en una ventana aparte. */
export function RolesSection({
  roles,
  features,
  memberCount,
}: {
  roles: Role[];
  features: Feature[];
  memberCount: Map<string, number>;
}) {
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState<Role | null>(null);
  const [editingAccess, setEditingAccess] = useState<Role | null>(null);
  const [deleting, setDeleting] = useState<Role | null>(null);

  const remove = useMutation({
    mutationFn: (role: Role) => deleteRole(role.key),
    onSuccess: (_data, role) => {
      toast.success(`Rol «${role.name}» eliminado`);
      qc.invalidateQueries({ queryKey: roleKeys.list() });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const deletingCount = deleting ? (memberCount.get(deleting.key) ?? 0) : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Crea roles para tu equipo (por ejemplo, asistentes) y elige qué puede ver, editar o
          eliminar cada uno.
        </p>
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4" aria-hidden />
          Nuevo rol
        </Button>
      </div>

      <Card>
        <CardContent className="overflow-x-auto pt-6">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="pb-2 pr-4 font-medium">Rol</th>
                <th className="pb-2 pr-4 font-medium">Tipo</th>
                <th className="pb-2 pr-4 font-medium">Accesos</th>
                <th className="pb-2 pr-4 text-center font-medium">Usuarios</th>
                <th className="pb-2 text-right font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {roles.map((role) => (
                <tr key={role.key} className="border-t border-border/60">
                  <td className="max-w-64 py-3 pr-4">
                    <div className="font-medium">{role.name}</div>
                    {role.description && (
                      <div className="text-xs text-muted-foreground">{role.description}</div>
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    <Badge variant={role.is_system ? "secondary" : "outline"}>
                      {role.is_system ? "Sistema" : "Personalizado"}
                    </Badge>
                  </td>
                  <td className="py-3 pr-4 text-muted-foreground">
                    {accessSummary(role, features)}
                  </td>
                  <td className="py-3 pr-4 text-center tabular-nums">
                    {memberCount.get(role.key) ?? 0}
                  </td>
                  <td className="py-3">
                    {/* Los roles de sistema son fijos: la BD no permite cambiarlos ni borrarlos. */}
                    {!role.is_system && (
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          aria-label={`Editar los accesos del rol ${role.name}`}
                          onClick={() => setEditingAccess(role)}
                        >
                          <SlidersHorizontal className="h-4 w-4" aria-hidden />
                          Accesos
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Editar el nombre del rol ${role.name}`}
                          onClick={() => setRenaming(role)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Eliminar el rol ${role.name}`}
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleting(role)}
                          disabled={remove.isPending}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {creating && <RoleFormDialog onClose={() => setCreating(false)} />}
      {renaming && <RoleFormDialog role={renaming} onClose={() => setRenaming(null)} />}
      {editingAccess && (
        <RolePermissionsDialog
          role={editingAccess}
          features={features}
          onClose={() => setEditingAccess(null)}
        />
      )}
      {deleting && (
        <AlertDialog open onOpenChange={(open) => !open && setDeleting(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Eliminar el rol «{deleting.name}»</AlertDialogTitle>
              <AlertDialogDescription>
                {deletingCount > 0
                  ? `Lo tienen ${deletingCount} usuario(s): cámbiales el rol antes de borrarlo.`
                  : "Esta acción no se puede deshacer."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => remove.mutate(deleting)}
                disabled={deletingCount > 0}
              >
                Eliminar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
