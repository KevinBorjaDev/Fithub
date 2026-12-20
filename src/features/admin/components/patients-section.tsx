import { LayoutDashboard, Pencil, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EditPatientDialog } from "@/features/admin/components/edit-patient-dialog";
import { PatientModulesDialog } from "@/features/admin/components/patient-modules-dialog";
import type { Patient } from "@/features/patients/api";
import { useGoal, useSport } from "@/features/catalogs/use-catalog-item";
import { ProfileAvatar } from "@/features/profiles/components/profile-avatar";
import { UserStatusBadge, UserStatusSelect } from "@/features/profiles/components/user-status";
import { useUserStatuses } from "@/features/profiles/queries";
import { PENDING_STATUS } from "@/features/profiles/status";
import { useChangeUserStatus } from "@/features/profiles/use-change-user-status";

const ALL_STATUSES = "__all__";
/** Paciente con la ventana de módulos abierta: se reabre al volver de uno de ellos. */
const VIEWING_KEY = "admin:viewingPatient";

const displayName = (p: Patient) => p.full_name ?? p.email ?? "Paciente";

function readViewing(): string | null {
  try {
    return sessionStorage.getItem(VIEWING_KEY);
  } catch {
    return null;
  }
}

/** Lista de pacientes con búsqueda, estado, edición y acceso a sus módulos. */
export function PatientsSection({ patients, canEdit }: { patients: Patient[]; canEdit: boolean }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(ALL_STATUSES);
  const [editing, setEditing] = useState<Patient | null>(null);
  const [viewingId, setViewingId] = useState(readViewing);

  const changeViewing = (id: string | null) => {
    try {
      if (id) sessionStorage.setItem(VIEWING_KEY, id);
      else sessionStorage.removeItem(VIEWING_KEY);
    } catch {
      // Sin sessionStorage solo se pierde reabrir la ventana al volver.
    }
    setViewingId(id);
  };

  const { data: statuses = [] } = useUserStatuses();
  const goal = useGoal();
  const sport = useSport();
  const changeStatus = useChangeUserStatus();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter(
      (p) =>
        (statusFilter === ALL_STATUSES || p.status === statusFilter) &&
        (!q ||
          [p.full_name, p.email, sport(p.sport)?.name, goal(p.goal)?.name].some((v) =>
            (v ?? "").toLowerCase().includes(q),
          )),
    );
  }, [patients, search, statusFilter, goal, sport]);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-base">Pacientes ({filtered.length})</CardTitle>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <div className="relative sm:w-72">
              <Search
                className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground"
                aria-hidden
              />
              <Input
                aria-label="Buscar pacientes"
                placeholder="Buscar por nombre, correo, deporte, objetivo…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger aria-label="Filtrar por estado" className="sm:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_STATUSES}>Todos los estados</SelectItem>
                {/* Los pacientes se registran solos: nunca quedan pendientes de activación. */}
                {statuses
                  .filter((s) => s.key !== PENDING_STATUS)
                  .map((s) => (
                    <SelectItem key={s.key} value={s.key}>
                      {s.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {filtered.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {patients.length === 0 ? "Aún no hay pacientes registrados." : "Sin resultados."}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {filtered.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
                <ProfileAvatar profile={p} />
                <div className="min-w-0 flex-1 basis-48">
                  <div className="truncate font-medium">{displayName(p)}</div>
                  <div className="truncate text-xs text-muted-foreground">{p.email}</div>
                </div>
                <div className="hidden max-w-48 flex-col items-end text-xs text-muted-foreground lg:flex">
                  <span className="max-w-full truncate">
                    {sport(p.sport)?.name ?? "Sin deporte"}
                  </span>
                  <span className="max-w-full truncate">
                    {goal(p.goal)?.name ?? "Sin objetivo"}
                  </span>
                </div>
                {canEdit ? (
                  <>
                    <UserStatusSelect
                      label={`Estado de ${displayName(p)}`}
                      value={p.status}
                      onChange={(status) => changeStatus.mutate({ id: p.id, status })}
                      disabled={changeStatus.isPending}
                      className="w-36"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`Editar los datos de ${displayName(p)}`}
                      onClick={() => setEditing(p)}
                    >
                      <Pencil className="h-4 w-4" aria-hidden />
                      Editar
                    </Button>
                  </>
                ) : (
                  <UserStatusBadge status={p.status} />
                )}
                <Button
                  size="sm"
                  aria-label={`Ver los módulos de ${displayName(p)}`}
                  onClick={() => changeViewing(p.id)}
                  style={{ background: "var(--gradient-primary)" }}
                  className="text-primary-foreground"
                >
                  <LayoutDashboard className="h-4 w-4" aria-hidden />
                  Ver módulos
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      {editing && <EditPatientDialog patient={editing} onClose={() => setEditing(null)} />}
      <PatientModulesDialog
        patient={patients.find((p) => p.id === viewingId) ?? null}
        onClose={() => changeViewing(null)}
      />
    </Card>
  );
}
