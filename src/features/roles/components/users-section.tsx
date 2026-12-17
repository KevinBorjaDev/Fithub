import { useMutation, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Pencil, Search, UserPlus } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import type { Profile } from "@/features/profiles/api";
import { ProfileAvatar } from "@/features/profiles/components/profile-avatar";
import { UserStatusSelect } from "@/features/profiles/components/user-status";
import { useChangeUserStatus } from "@/features/profiles/use-change-user-status";
import { PENDING_STATUS } from "@/features/profiles/status";
import {
  assignRole,
  resetProvisionalPassword,
  type Role,
  type RoleAssignment,
} from "@/features/roles/api";
import {
  CredentialsDialog,
  type Credentials,
} from "@/features/roles/components/credentials-dialog";
import { CreateUserDialog } from "@/features/roles/components/create-user-dialog";
import { EditUserDialog } from "@/features/roles/components/edit-user-dialog";
import { roleKeys } from "@/features/roles/queries";
import { errorMessage } from "@/lib/errors";

const ALL_ROLES = "__all__";

const displayName = (p: Profile) => p.full_name ?? p.email ?? "Usuario";

/** Usuarios del equipo, con su rol y su estado. Los pacientes tienen su propia lista en el panel. */
export function UsersSection({
  roles,
  assignments,
  profiles,
  currentUserId,
}: {
  roles: Role[];
  assignments: RoleAssignment[];
  profiles: Profile[];
  currentUserId: string | null;
}) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState(ALL_ROLES);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [credentials, setCredentials] = useState<Credentials | null>(null);
  const [change, setChange] = useState<{ profile: Profile; role: Role } | null>(null);

  const roleByUser = useMemo(
    () => new Map(assignments.map((a) => [a.user_id, a.role])),
    [assignments],
  );

  // Nadie del equipo pasa a paciente desde aquí: desaparecería de la lista.
  const teamRoles = roles.filter((r) => r.key !== PATIENT_ROLE);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return profiles.filter(
      (p) =>
        roleByUser.get(p.id) !== PATIENT_ROLE &&
        (roleFilter === ALL_ROLES || roleByUser.get(p.id) === roleFilter) &&
        (!q ||
          (p.full_name ?? "").toLowerCase().includes(q) ||
          (p.email ?? "").toLowerCase().includes(q)),
    );
  }, [profiles, roleByUser, roleFilter, search]);

  const changeStatus = useChangeUserStatus();
  const resetPassword = useMutation({
    mutationFn: (p: Profile) => resetProvisionalPassword(p.id),
    onSuccess: (password, p) => setCredentials({ email: p.email ?? "", password }),
    onError: (err) => toast.error(errorMessage(err)),
  });

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-base">Usuarios ({filtered.length})</CardTitle>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <div className="relative sm:w-64">
              <Search
                className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground"
                aria-hidden
              />
              <Input
                aria-label="Buscar usuarios"
                placeholder="Buscar por nombre o correo…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8"
              />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger aria-label="Filtrar por rol" className="sm:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_ROLES}>Todos los roles</SelectItem>
                {teamRoles.map((r) => (
                  <SelectItem key={r.key} value={r.key}>
                    {r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={() => setCreating(true)}>
              <UserPlus className="h-4 w-4" aria-hidden />
              Crear usuario
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {filtered.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Sin resultados.</p>
        ) : (
          <ul className="divide-y divide-border">
            {filtered.map((p) => {
              const role = roleByUser.get(p.id) ?? "";
              const isSelf = p.id === currentUserId;
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
                  <ProfileAvatar profile={p} />
                  <div className="min-w-0 flex-1 basis-48">
                    <div className="flex items-center gap-2 font-medium">
                      <span className="truncate">{displayName(p)}</span>
                      {isSelf && <Badge variant="outline">Tú</Badge>}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">{p.email}</div>
                  </div>
                  {/* Nadie cambia su propio rol: la BD impide además quitarse el de admin. */}
                  <Select
                    value={role}
                    disabled={isSelf}
                    onValueChange={(key) => {
                      const next = roles.find((r) => r.key === key);
                      if (next && key !== role) setChange({ profile: p, role: next });
                    }}
                  >
                    <SelectTrigger aria-label={`Rol de ${displayName(p)}`} className="w-44">
                      <SelectValue placeholder="Sin rol" />
                    </SelectTrigger>
                    <SelectContent>
                      {teamRoles.map((r) => (
                        <SelectItem key={r.key} value={r.key}>
                          {r.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {/* La BD impide dejar sin acceso a un admin: antes hay que cambiarle el rol. */}
                  <UserStatusSelect
                    label={`Estado de ${displayName(p)}`}
                    value={p.status}
                    onChange={(status) => changeStatus.mutate({ id: p.id, status })}
                    disabled={role === ADMIN_ROLE || changeStatus.isPending}
                    className="w-36"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`Editar los datos de ${displayName(p)}`}
                    onClick={() => setEditing(p)}
                    disabled={isSelf}
                  >
                    <Pencil className="h-4 w-4" aria-hidden />
                    Editar
                  </Button>
                  {p.status === PENDING_STATUS && (
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`Generar otra contraseña provisional para ${displayName(p)}`}
                      onClick={() => resetPassword.mutate(p)}
                      disabled={resetPassword.isPending}
                    >
                      <KeyRound className="h-4 w-4" aria-hidden />
                      Nueva contraseña
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
      {creating && (
        <CreateUserDialog
          roles={roles}
          onClose={() => setCreating(false)}
          onCreated={(created) => {
            setCreating(false);
            setCredentials(created);
          }}
        />
      )}
      {editing && <EditUserDialog profile={editing} onClose={() => setEditing(null)} />}
      {credentials && (
        <CredentialsDialog credentials={credentials} onClose={() => setCredentials(null)} />
      )}
      {change && (
        <ChangeRoleDialog
          profile={change.profile}
          role={change.role}
          onClose={() => setChange(null)}
        />
      )}
    </Card>
  );
}

function ChangeRoleDialog({
  profile,
  role,
  onClose,
}: {
  profile: Profile;
  role: Role;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const assign = useMutation({
    mutationFn: () => assignRole(profile.id, role.key),
    onSuccess: () => {
      toast.success("Rol actualizado");
      qc.invalidateQueries({ queryKey: roleKeys.assignments() });
      onClose();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cambiar rol</DialogTitle>
          <DialogDescription>
            {displayName(profile)} pasará a tener el rol «{role.name}», que reemplaza al actual. Lo
            verá en la app la próxima vez que entre.
          </DialogDescription>
        </DialogHeader>
        {role.key === ADMIN_ROLE && (
          <p className="rounded-md bg-amber-500/10 p-2 text-xs text-amber-700 dark:text-amber-400">
            Administrador da control total, incluida la gestión de usuarios y roles. Asígnalo solo a
            dueños del consultorio.
          </p>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={assign.isPending}>
            Cancelar
          </Button>
          <Button onClick={() => assign.mutate()} disabled={assign.isPending}>
            {assign.isPending ? "Guardando…" : "Cambiar rol"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
