import { LoadingState, QueryErrorState } from "@/components/query-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useProfiles } from "@/features/profiles/queries";
import { createTrainingPlan } from "@/features/training/api";
import { PlanEditor } from "@/features/training/components/plan-editor";
import { trainingKeys, useTrainingPlan } from "@/features/training/queries";
import { useAuth } from "@/hooks/use-auth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { ArrowLeft, Dumbbell, Loader2, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

const routeApi = getRouteApi("/_authenticated/training");

export function TrainingPage() {
  const { user, can, loading } = useAuth();
  const canView = can("training.view");
  const canEdit = can("training.edit");
  const qc = useQueryClient();
  const { patient: patientParam } = routeApi.useSearch();
  const [selectedPatient, setSelectedPatient] = useState<string | null>(patientParam ?? null);
  useEffect(() => {
    if (patientParam) setSelectedPatient(patientParam);
  }, [patientParam]);

  const targetUserId = canView ? selectedPatient : (user?.id ?? null);

  const { data: patients } = useProfiles({ enabled: canView });

  useEffect(() => {
    if (canView && !selectedPatient && patients && patients.length > 0) {
      setSelectedPatient(patients[0].id);
    }
  }, [canView, selectedPatient, patients]);

  const planQuery = useTrainingPlan(targetUserId);
  const { data: plan, isLoading: planLoading } = planQuery;

  const createPlan = useMutation({
    mutationFn: async () => {
      if (!targetUserId) throw new Error("Sin paciente");
      return createTrainingPlan({ userId: targetUserId, createdBy: user?.id ?? null });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: trainingKeys.plans() });
      toast.success("Plan creado");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card/60 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-3">
            <Link to="/dashboard" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <Dumbbell className="h-5 w-5 text-primary" />
            <div>
              <h1 className="text-lg font-semibold leading-tight">Plan de entrenamiento</h1>
              <p className="text-xs text-muted-foreground">Rutina semanal y cargas</p>
            </div>
          </div>
          {canView && <Badge variant="secondary">Personal</Badge>}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 space-y-6">
        {canView && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Paciente</CardTitle>
            </CardHeader>
            <CardContent>
              <Select value={selectedPatient ?? ""} onValueChange={(v) => setSelectedPatient(v)}>
                <SelectTrigger className="max-w-md">
                  <SelectValue placeholder="Selecciona un paciente" />
                </SelectTrigger>
                <SelectContent>
                  {(patients ?? []).map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.full_name ?? p.email ?? p.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>
        )}

        {!targetUserId ? (
          <p className="text-sm text-muted-foreground">Selecciona un paciente para ver su plan.</p>
        ) : planQuery.isError ? (
          <QueryErrorState query={planQuery} />
        ) : planLoading ? (
          <LoadingState />
        ) : !plan ? (
          <Card>
            <CardContent className="py-10 text-center space-y-4">
              <p className="text-muted-foreground">
                Este paciente aún no tiene plan de entrenamiento.
              </p>
              {canEdit && (
                <Button onClick={() => createPlan.mutate()} disabled={createPlan.isPending}>
                  <Plus className="mr-2 h-4 w-4" /> Crear plan
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <PlanEditor plan={plan} canEdit={canEdit} />
        )}
      </main>
    </div>
  );
}
