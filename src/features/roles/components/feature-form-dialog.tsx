import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ACTIONS, type Action } from "@/features/roles/actions";
import { createFeature, updateFeature, type Feature } from "@/features/roles/api";
import { roleKeys } from "@/features/roles/queries";
import { errorMessage } from "@/lib/errors";

/** Crear una funcionalidad (sin `feature`) o editarla. El padre la monta al abrir. */
export function FeatureFormDialog({
  feature,
  onClose,
}: {
  feature?: Feature;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState(feature?.name ?? "");
  const [description, setDescription] = useState(feature?.description ?? "");
  const [actions, setActions] = useState<Action[]>(() =>
    ACTIONS.map((a) => a.key).filter(
      (key) => !feature || feature.permissions.some((p) => p.action === key),
    ),
  );
  const removesActions =
    !!feature && feature.permissions.some((p) => !actions.some((a) => a === p.action));

  const save = useMutation({
    mutationFn: async () => {
      const input = { name: name.trim(), description: description.trim(), actions };
      if (feature) await updateFeature(feature.key, input);
      else await createFeature(input);
    },
    onSuccess: () => {
      toast.success(
        feature ? "Funcionalidad actualizada" : "Funcionalidad creada: ahora da acceso en Roles",
      );
      qc.invalidateQueries({ queryKey: roleKeys.all });
      onClose();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const valid = !!name.trim() && actions.length > 0;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{feature ? "Editar funcionalidad" : "Nueva funcionalidad"}</DialogTitle>
          <DialogDescription>
            {feature
              ? "Cambiar el nombre no afecta a los accesos de los roles."
              : "Aparecerá en la tabla de accesos de cada rol. Su módulo debe desarrollarse aparte."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) save.mutate();
          }}
        >
          <label className="block space-y-1">
            <span className="text-xs font-medium text-muted-foreground">Nombre</span>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Citas, Pagos"
              maxLength={60}
              autoFocus
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-muted-foreground">
              Descripción (opcional)
            </span>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </label>
          {!feature?.is_system && (
            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-muted-foreground">
                Acciones disponibles
              </legend>
              <div className="flex flex-wrap gap-4">
                {ACTIONS.map((a) => (
                  <label key={a.key} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-primary"
                      checked={actions.includes(a.key)}
                      onChange={(e) =>
                        setActions((prev) =>
                          e.target.checked ? [...prev, a.key] : prev.filter((k) => k !== a.key),
                        )
                      }
                    />
                    {a.label}
                  </label>
                ))}
              </div>
              {removesActions && (
                <p className="rounded-md bg-amber-500/10 p-2 text-xs text-amber-700 dark:text-amber-400">
                  Las acciones que quites se quitarán también de los roles que las tengan.
                </p>
              )}
            </fieldset>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose} disabled={save.isPending}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!valid || save.isPending}>
              {save.isPending ? "Guardando…" : feature ? "Guardar" : "Crear funcionalidad"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
