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
import { createRole, updateRole, type Role } from "@/features/roles/api";
import { roleKeys } from "@/features/roles/queries";
import { errorMessage } from "@/lib/errors";

/** Crear un rol (sin `role`) o renombrarlo (con `role`). El padre la monta al abrir. */
export function RoleFormDialog({ role, onClose }: { role?: Role; onClose: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");

  const save = useMutation({
    mutationFn: async () => {
      const input = { name: name.trim(), description: description.trim() || null };
      if (role) await updateRole(role.key, input);
      else await createRole(input);
    },
    onSuccess: () => {
      toast.success(role ? "Rol actualizado" : "Rol creado: ahora elige sus permisos");
      qc.invalidateQueries({ queryKey: roleKeys.list() });
      onClose();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{role ? "Editar rol" : "Nuevo rol"}</DialogTitle>
          <DialogDescription>
            {role
              ? "Cambiar el nombre no afecta a quienes ya tienen el rol."
              : "Después de crearlo podrás marcar qué puede hacer."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) save.mutate();
          }}
        >
          <label className="block space-y-1">
            <span className="text-xs font-medium text-muted-foreground">Nombre</span>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Asistente, Nutricionista asociado"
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
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose} disabled={save.isPending}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!name.trim() || save.isPending}>
              {save.isPending ? "Guardando…" : role ? "Guardar" : "Crear rol"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
