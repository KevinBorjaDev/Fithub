import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ADMIN_ROLE } from "@/features/auth/permissions";
import { deleteRole, type Feature, type Role } from "@/features/roles/api";
import { RoleFormDialog } from "@/features/roles/components/role-form-dialog";
import { RolePermissionsEditor } from "@/features/roles/components/role-permissions-editor";
import { roleKeys } from "@/features/roles/queries";
import { errorMessage } from "@/lib/errors";

export function RoleCard({
  role,
  features,
  memberCount,
}: {
  role: Role;
  features: Feature[];
  memberCount: number;
}) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);

  const remove = useMutation({
    mutationFn: () => deleteRole(role.key),
    onSuccess: () => {
      toast.success(`Rol «${role.name}» eliminado`);
      qc.invalidateQueries({ queryKey: roleKeys.list() });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="flex flex-wrap items-center gap-2 text-base">
              {role.name}
              <Badge variant={role.is_system ? "secondary" : "outline"}>
                {role.is_system ? "Sistema" : "Personalizado"}
              </Badge>
            </CardTitle>
            {role.description && <CardDescription>{role.description}</CardDescription>}
          </div>
          {!role.is_system && (
            <div className="flex shrink-0 gap-1">
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Editar el rol ${role.name}`}
                onClick={() => setEditing(true)}
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Eliminar el rol ${role.name}`}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Eliminar el rol «{role.name}»</AlertDialogTitle>
                    <AlertDialogDescription>
                      {memberCount > 0
                        ? `Lo tienen ${memberCount} usuario(s): quítaselo antes de borrarlo.`
                        : "Esta acción no se puede deshacer."}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={() => remove.mutate()} disabled={memberCount > 0}>
                      Eliminar
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex-1 space-y-3">
        {role.is_system ? (
          <p className="text-sm text-muted-foreground">
            {role.key === ADMIN_ROLE
              ? "Tiene todos los permisos, incluidos los que se agreguen en el futuro, y es el único que gestiona roles."
              : "Ve y edita solo su propia información. Se asigna automáticamente al registrarse."}
          </p>
        ) : (
          <RolePermissionsEditor key={role.permissions.join("|")} role={role} features={features} />
        )}
        <p className="text-xs text-muted-foreground">
          {memberCount === 1 ? "1 usuario" : `${memberCount} usuarios`} con este rol
        </p>
      </CardContent>
      {editing && <RoleFormDialog role={role} onClose={() => setEditing(false)} />}
    </Card>
  );
}
