import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Users } from "lucide-react";
import { useEffect } from "react";

import { LoadingState, QueryErrorState } from "@/components/query-states";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PatientsSection } from "@/features/admin/components/patients-section";
import { usePatients } from "@/features/patients/queries";
import { useAuth } from "@/hooks/use-auth";

/** Pacientes del consultorio. Entra quien tenga `patients.view`; editar pide `patients.edit`. */
export function PatientsPage() {
  const { can, loading } = useAuth();
  const canView = can("patients.view");
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !canView) navigate({ to: "/dashboard", replace: true });
  }, [loading, canView, navigate]);

  const patientsQuery = usePatients({ enabled: canView });

  if (loading || !canView) return <LoadingState className="min-h-[50vh]" />;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:py-10">
      <Button asChild variant="ghost" size="sm">
        <Link to="/admin">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver al panel
        </Link>
      </Button>

      <Card style={{ boxShadow: "var(--shadow-elegant)" }}>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
              style={{ background: "var(--gradient-primary)" }}
            >
              <Users className="h-5 w-5 text-primary-foreground" aria-hidden />
            </div>
            <div>
              <CardTitle>Administrar pacientes</CardTitle>
              <CardDescription>
                Sus datos, las fechas de su programa, su estado y el acceso a sus módulos.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
      </Card>

      {patientsQuery.isError ? (
        <QueryErrorState query={patientsQuery} title="No se pudieron cargar los pacientes" />
      ) : patientsQuery.isLoading ? (
        <LoadingState label="Cargando pacientes…" />
      ) : (
        <PatientsSection patients={patientsQuery.data ?? []} canEdit={can("patients.edit")} />
      )}
    </div>
  );
}
