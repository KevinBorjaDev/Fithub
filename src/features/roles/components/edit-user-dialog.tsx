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
import type { Profile } from "@/features/profiles/api";
import { profileKeys } from "@/features/profiles/queries";
import { updateUser } from "@/features/roles/api";
import { userDataSchema } from "@/features/roles/user-schema";
import { errorMessage } from "@/lib/errors";
import { firstIssue } from "@/lib/validation";

/** Nombre y correo de alguien del equipo. El rol y el estado se cambian en la lista. */
export function EditUserDialog({ profile, onClose }: { profile: Profile; onClose: () => void }) {
  const qc = useQueryClient();
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [email, setEmail] = useState(profile.email ?? "");
  const emailChanged = email.trim().toLowerCase() !== (profile.email ?? "").toLowerCase();
  const changed = emailChanged || fullName.trim() !== (profile.full_name ?? "");

  const save = useMutation({
    mutationFn: updateUser,
    onSuccess: () => {
      toast.success("Usuario actualizado");
      qc.invalidateQueries({ queryKey: profileKeys.all });
      onClose();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = userDataSchema.safeParse({ fullName, email });
    if (!parsed.success) {
      toast.error(firstIssue(parsed.error));
      return;
    }
    save.mutate({ userId: profile.id, ...parsed.data });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !save.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar usuario</DialogTitle>
          <DialogDescription>El rol y el estado se cambian desde la lista.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit} noValidate>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-muted-foreground">Nombre completo</span>
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              maxLength={120}
              autoComplete="off"
              autoFocus
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-muted-foreground">Correo</span>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="off"
            />
          </label>
          {emailChanged && (
            <p className="rounded-md bg-amber-500/10 p-2 text-xs text-amber-700 dark:text-amber-400">
              Desde ahora tendrá que iniciar sesión con el correo nuevo. Su contraseña no cambia.
              Avísale, porque no se le envía ningún mensaje.
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose} disabled={save.isPending}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!changed || save.isPending}>
              {save.isPending ? "Guardando…" : "Guardar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
