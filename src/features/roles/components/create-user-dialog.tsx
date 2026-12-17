import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ADMIN_ROLE, PATIENT_ROLE } from "@/features/auth/permissions";
import { profileKeys } from "@/features/profiles/queries";
import { createUser, type Role } from "@/features/roles/api";
import type { Credentials } from "@/features/roles/components/credentials-dialog";
import { roleKeys } from "@/features/roles/queries";
import { errorMessage } from "@/lib/errors";
import { firstIssue } from "@/lib/validation";

// Las mismas reglas que valida la Edge Function create-user.
const userSchema = z.object({
  fullName: z.string().trim().min(1, "Escribe el nombre").max(120, "El nombre es demasiado largo"),
  email: z.string().trim().email("Escribe un correo válido").max(255),
  role: z.string().min(1, "Elige un rol"),
});

/** Crea una cuenta del equipo. Los pacientes no se crean aquí: se registran ellos mismos. */
export function CreateUserDialog({
  roles,
  onClose,
  onCreated,
}: {
  roles: Role[];
  onClose: () => void;
  onCreated: (credentials: Credentials) => void;
}) {
  const qc = useQueryClient();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");

  const create = useMutation({
    mutationFn: createUser,
    onSuccess: (password, input) => {
      qc.invalidateQueries({ queryKey: profileKeys.all });
      qc.invalidateQueries({ queryKey: roleKeys.assignments() });
      onCreated({ email: input.email, password });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = userSchema.safeParse({ fullName, email, role });
    if (!parsed.success) {
      toast.error(firstIssue(parsed.error));
      return;
    }
    create.mutate(parsed.data);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !create.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Crear usuario</DialogTitle>
          <DialogDescription>
            Para tu equipo. Los pacientes se registran ellos mismos desde la pantalla de acceso.
          </DialogDescription>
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
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">Rol</span>
            <Select value={role} onValueChange={setRole}>
              <SelectTrigger aria-label="Rol">
                <SelectValue placeholder="Elige un rol" />
              </SelectTrigger>
              <SelectContent>
                {roles
                  .filter((r) => r.key !== PATIENT_ROLE)
                  .map((r) => (
                    <SelectItem key={r.key} value={r.key}>
                      {r.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          {role === ADMIN_ROLE && (
            <p className="rounded-md bg-amber-500/10 p-2 text-xs text-amber-700 dark:text-amber-400">
              Administrador da control total, incluida la gestión de usuarios y roles. Asígnalo solo
              a dueños del consultorio.
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            Al crearlo verás una contraseña provisional para entregársela. La primera vez que entre
            tendrá que cambiarla por la suya.
          </p>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose} disabled={create.isPending}>
              Cancelar
            </Button>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? "Creando…" : "Crear usuario"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
