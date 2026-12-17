import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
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
import { Card, CardContent } from "@/components/ui/card";
import { isPermission } from "@/features/auth/permissions";
import { ACTIONS } from "@/features/roles/actions";
import { deleteFeature, type Feature, type Role } from "@/features/roles/api";
import { FeatureFormDialog } from "@/features/roles/components/feature-form-dialog";
import { roleKeys } from "@/features/roles/queries";
import { errorMessage } from "@/lib/errors";

/** Mantenedor de funcionalidades: sobre ellas se definen los accesos de cada rol. */
export function FeaturesSection({ features, roles }: { features: Feature[]; roles: Role[] }) {
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Feature | null>(null);

  const remove = useMutation({
    mutationFn: (feature: Feature) => deleteFeature(feature.key),
    onSuccess: (_data, feature) => {
      toast.success(`Funcionalidad «${feature.name}» eliminada`);
      qc.invalidateQueries({ queryKey: roleKeys.all });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const rolesWith = (feature: Feature) =>
    roles.filter((r) => feature.permissions.some((p) => r.permissions.includes(p.key)));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted-foreground">
          Las partes de la app a las que das acceso desde cada rol. Una funcionalidad nueva queda
          lista para asignarla, pero no hace nada hasta que se desarrolle su módulo.
        </p>
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4" aria-hidden />
          Nueva funcionalidad
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          <ul className="divide-y divide-border">
            {features.map((feature) => {
              const withAccess = rolesWith(feature);
              // El código conoce sus claves: hay pantallas que la usan.
              const inCode = feature.permissions.some((p) => isPermission(p.key));
              return (
                <li key={feature.key} className="flex flex-wrap items-start gap-3 py-3">
                  <div className="min-w-0 flex-1 basis-64 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 font-medium">
                      {feature.name}
                      <Badge variant={feature.is_system ? "secondary" : "outline"}>
                        {feature.is_system ? "Sistema" : "Personalizada"}
                      </Badge>
                      {!inCode && <Badge variant="outline">Módulo sin desarrollar</Badge>}
                    </div>
                    {feature.description && (
                      <p className="text-sm text-muted-foreground">{feature.description}</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Clave: <code>{feature.key}</code> · Roles con permisos:{" "}
                      {["Administrador", ...withAccess.map((r) => r.name)].join(", ")}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ACTIONS.filter((a) => feature.permissions.some((p) => p.action === a.key)).map(
                      (a) => (
                        <Badge key={a.key} variant="secondary">
                          {a.label}
                        </Badge>
                      ),
                    )}
                  </div>
                  <div className="flex w-20 shrink-0 justify-end gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Editar la funcionalidad ${feature.name}`}
                      onClick={() => setEditing(feature)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    {!feature.is_system && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Eliminar la funcionalidad ${feature.name}`}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              Eliminar la funcionalidad «{feature.name}»
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              {withAccess.length > 0 &&
                                `Estos roles perderán su acceso: ${withAccess.map((r) => r.name).join(", ")}. `}
                              Esta acción no se puede deshacer.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => remove.mutate(feature)}>
                              Eliminar
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>

      {creating && <FeatureFormDialog onClose={() => setCreating(false)} />}
      {editing && <FeatureFormDialog feature={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
