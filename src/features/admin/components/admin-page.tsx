import { useNavigate } from "@tanstack/react-router";
import { ListChecks, UserCog, Users } from "lucide-react";
import { useEffect, useState } from "react";

import { LoadingState, QueryErrorState } from "@/components/query-states";
import { AdminModuleCard } from "@/features/admin/components/admin-module-card";
import { ConsultationCalendar } from "@/features/admin/components/consultation-calendar";
import { EditPatientDialog } from "@/features/admin/components/edit-patient-dialog";
import type { Patient } from "@/features/patients/api";
import { usePatients } from "@/features/patients/queries";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

export function AdminPage() {
  const { can, isAdmin, loading } = useAuth();
  const canView = can("patients.view");
  const canEdit = can("patients.edit");
  const canCatalogs = can("catalogs.edit") || can("catalogs.delete");
  const cards = 1 + Number(isAdmin) + Number(canCatalogs);
  const navigate = useNavigate();
  const [editing, setEditing] = useState<Patient | null>(null);

  useEffect(() => {
    if (!loading && !canView) navigate({ to: "/dashboard", replace: true });
  }, [loading, canView, navigate]);

  const patientsQuery = usePatients({ enabled: canView });

  if (loading || !canView) return <LoadingState className="min-h-[50vh]" />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Panel de administración</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isAdmin
            ? "Gestiona a tus pacientes, a tu equipo y la agenda de consultas."
            : "Gestiona a los pacientes y la agenda de consultas."}
        </p>
      </div>

      <div
        className={cn("grid gap-4", cards > 1 && "md:grid-cols-2", cards > 2 && "lg:grid-cols-3")}
      >
        <AdminModuleCard
          to="/admin-patients"
          icon={Users}
          title="Administrar pacientes"
          description="Sus datos, programa, estado y acceso a sus módulos."
        />
        {isAdmin && (
          <AdminModuleCard
            to="/admin-users"
            icon={UserCog}
            title="Administrar usuarios"
            description="Administradores y equipo: roles, permisos y acceso."
          />
        )}
        {canCatalogs && (
          <AdminModuleCard
            to="/admin-catalogs"
            icon={ListChecks}
            title="Catálogos"
            description="Listas de opciones: deportes y objetivos de los pacientes."
          />
        )}
      </div>

      {patientsQuery.isError ? (
        <QueryErrorState query={patientsQuery} title="No se pudo cargar la agenda" />
      ) : patientsQuery.isLoading ? (
        <LoadingState label="Cargando agenda…" />
      ) : (
        <ConsultationCalendar
          patients={patientsQuery.data ?? []}
          onEdit={canEdit ? setEditing : undefined}
        />
      )}

      {editing && <EditPatientDialog patient={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
