import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ConsultationCalendar } from "@/features/admin/components/consultation-calendar";
import { EditPatientDialog } from "@/features/admin/components/edit-patient-dialog";
import { PatientModulesDialog } from "@/features/admin/components/patient-modules-dialog";
import { updateProfile, type Profile } from "@/features/profiles/api";
import { profileKeys, useProfiles } from "@/features/profiles/queries";
import { useAuth } from "@/hooks/use-auth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ClipboardList,
  LayoutDashboard,
  Pencil,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

export function AdminPage() {
  const { isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Profile | null>(null);
  const [accessing, setAccessing] = useState<Profile | null>(null);

  useEffect(() => {
    if (!loading && !isAdmin) navigate({ to: "/dashboard", replace: true });
  }, [loading, isAdmin, navigate]);

  const { data: patients, isLoading } = useProfiles({ enabled: isAdmin });

  // Restore floating modules dialog when returning to /admin
  useEffect(() => {
    if (!isAdmin || !patients || accessing) return;
    const stored =
      typeof window !== "undefined" ? sessionStorage.getItem("admin:viewingPatient") : null;
    if (!stored) return;
    const p = patients.find((x) => x.id === stored);
    if (p) setAccessing(p);
  }, [isAdmin, patients, accessing]);

  const openModules = (p: Profile) => {
    try {
      sessionStorage.setItem("admin:viewingPatient", p.id);
    } catch {
      /* ignore */
    }
    setAccessing(p);
  };
  const closeModules = () => {
    try {
      sessionStorage.removeItem("admin:viewingPatient");
    } catch {
      /* ignore */
    }
    setAccessing(null);
  };

  const filtered = useMemo(() => {
    if (!patients) return [];
    const q = search.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        (p.full_name ?? "").toLowerCase().includes(q) ||
        (p.email ?? "").toLowerCase().includes(q) ||
        (p.sport ?? "").toLowerCase().includes(q) ||
        (p.goal ?? "").toLowerCase().includes(q),
    );
  }, [patients, search]);

  const updateMut = useMutation({
    mutationFn: (p: Profile) =>
      updateProfile(p.id, {
        full_name: p.full_name,
        birth_date: p.birth_date,
        height_cm: p.height_cm,
        weight_kg: p.weight_kg,
        sport: p.sport,
        goal: p.goal,
        program_start_date: p.program_start_date,
        program_end_date: p.program_end_date,
        next_consultation_date: p.next_consultation_date,
        is_active: p.is_active,
      }),
    onSuccess: () => {
      toast.success("Paciente actualizado");
      qc.invalidateQueries({ queryKey: profileKeys.all });
      setEditing(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleActiveMut = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      updateProfile(id, { is_active }),
    onSuccess: (_d, v) => {
      toast.success(v.is_active ? "Paciente activado" : "Paciente desactivado");
      qc.invalidateQueries({ queryKey: profileKeys.all });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-sm text-muted-foreground">
        Cargando…
      </div>
    );
  }
  if (!isAdmin) return null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <Card style={{ boxShadow: "var(--shadow-elegant)" }}>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div
              className="h-10 w-10 rounded-lg flex items-center justify-center"
              style={{ background: "var(--gradient-primary)" }}
            >
              <ShieldCheck className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <CardTitle>Panel de administración</CardTitle>
              <CardDescription>
                Gestiona pacientes, sus datos antropométricos y objetivos.
              </CardDescription>
            </div>
          </div>
          <div className="pt-4">
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <Link to="/admin-surveys">
                  <ClipboardList className="h-4 w-4 mr-2" />
                  Ver encuestas mensuales
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/admin-nutri">
                  <Sparkles className="h-4 w-4 mr-2" />
                  Conoce a tu Nutri
                </Link>
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      <ConsultationCalendar patients={patients ?? []} onEdit={setEditing} />

      <Card style={{ boxShadow: "var(--shadow-elegant)" }}>
        <CardHeader>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">
                Pacientes {patients ? `(${patients.length})` : ""}
              </CardTitle>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="h-4 w-4 absolute left-2 top-2.5 text-muted-foreground" />
              <Input
                placeholder="Buscar por nombre, correo, deporte…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground py-8 text-center">Cargando pacientes…</p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              {search ? "Sin resultados." : "Aún no hay pacientes registrados."}
            </p>
          ) : (
            <div className="divide-y divide-border">
              {filtered.map((p) => (
                <div key={p.id} className="flex items-center gap-4 py-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={p.avatar_url ?? undefined} />
                    <AvatarFallback>
                      {(p.full_name ?? p.email ?? "?").slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate flex items-center gap-2">
                      {p.full_name ?? "Sin nombre"}
                      {p.is_active ? (
                        <Badge variant="secondary" className="text-[10px]">
                          Activo
                        </Badge>
                      ) : (
                        <Badge variant="destructive" className="text-[10px]">
                          Inactivo
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">{p.email}</div>
                  </div>
                  <div className="hidden sm:flex flex-col items-end text-xs text-muted-foreground">
                    <span>{p.sport ?? "—"}</span>
                    <span>{p.goal ?? "—"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label
                      htmlFor={`active-${p.id}`}
                      className="text-xs text-muted-foreground hidden md:block"
                    >
                      Acceso
                    </Label>
                    <Switch
                      id={`active-${p.id}`}
                      checked={p.is_active}
                      onCheckedChange={(v) => toggleActiveMut.mutate({ id: p.id, is_active: v })}
                    />
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setEditing(p)}>
                    <Pencil className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline ml-1">Editar</span>
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => openModules(p)}
                    style={{ background: "var(--gradient-primary)" }}
                    className="text-primary-foreground"
                  >
                    <LayoutDashboard className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline ml-1">Ver módulos</span>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <EditPatientDialog
        patient={editing}
        onClose={() => setEditing(null)}
        onSave={(p) => updateMut.mutate(p)}
        saving={updateMut.isPending}
      />
      <PatientModulesDialog patient={accessing} onClose={closeModules} />
    </div>
  );
}
