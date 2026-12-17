import { QueryErrorState } from "@/components/query-states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { replicateWeek1, updateTrainingPlan, type TrainingPlan } from "@/features/training/api";
import { SessionReport } from "@/features/training/components/session-report";
import { WeekPanel } from "@/features/training/components/week-panel";
import {
  trainingKeys,
  useTrainingDays,
  useTrainingExercises,
  useTrainingSets,
} from "@/features/training/queries";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FileBarChart, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export function PlanEditor({ plan, canEdit }: { plan: TrainingPlan; canEdit: boolean }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState(plan.title);
  const [objective, setObjective] = useState(plan.objective ?? "");
  const [startDate, setStartDate] = useState(plan.start_date);
  const [weeksCount, setWeeksCount] = useState(plan.weeks_count);
  const [daysPerWeek, setDaysPerWeek] = useState(plan.days_per_week ?? 7);

  useEffect(() => {
    setTitle(plan.title);
    setObjective(plan.objective ?? "");
    setStartDate(plan.start_date);
    setWeeksCount(plan.weeks_count);
    setDaysPerWeek(plan.days_per_week ?? 7);
  }, [plan.id, plan.title, plan.objective, plan.start_date, plan.weeks_count, plan.days_per_week]);

  const saveInfo = useMutation({
    mutationFn: async () => {
      await updateTrainingPlan(plan.id, {
        title,
        objective,
        start_date: startDate,
        weeks_count: weeksCount,
        days_per_week: daysPerWeek,
      });
      // Auto-replicar Semana 1 a las nuevas semanas si aumentó la duración
      if (weeksCount > 1) {
        await replicateWeek1({
          planId: plan.id,
          days: days ?? [],
          exercises: exercises ?? [],
          sets: sets ?? [],
          targetWeeks: Array.from({ length: weeksCount - 1 }, (_, i) => i + 2),
        });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: trainingKeys.plan(plan.user_id) });
      qc.invalidateQueries({ queryKey: trainingKeys.planContent(plan.id) });
      toast.success("Guardado");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const daysQuery = useTrainingDays(plan.id);
  const days = daysQuery.data;
  const exercisesQuery = useTrainingExercises(plan.id, days);
  const exercises = exercisesQuery.data;
  const setsQuery = useTrainingSets(plan.id, exercises);
  const sets = setsQuery.data;
  // Si falla cualquiera de las tres, el plan no se puede mostrar ni editar con seguridad.
  const failedQuery = [daysQuery, exercisesQuery, setsQuery].find((q) => q.isError);

  const weeks = Array.from({ length: plan.weeks_count }, (_, i) => i + 1);

  return (
    <div className="space-y-6">
      {/* General info */}
      <Card>
        <CardHeader>
          <CardTitle>Información general del plan</CardTitle>
          <CardDescription>Datos generales de la rutina semanal.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-4">
          <div className="md:col-span-2">
            <Label>Título</Label>
            <Input
              aria-label="Título"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={!canEdit}
            />
          </div>
          <div>
            <Label>Fecha de inicio</Label>
            <Input
              aria-label="Fecha de inicio"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              disabled={!canEdit}
            />
          </div>
          <div>
            <Label>Duración (semanas)</Label>
            <Select
              value={String(weeksCount)}
              onValueChange={(v) => setWeeksCount(Number(v))}
              disabled={!canEdit}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n} semana{n > 1 ? "s" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Días de entrenamiento por semana</Label>
            <Select
              value={String(daysPerWeek)}
              onValueChange={(v) => setDaysPerWeek(Number(v))}
              disabled={!canEdit}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 7 }, (_, i) => i + 1).map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n} día{n > 1 ? "s" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-4">
            <Label>Objetivo del entrenamiento</Label>
            <Textarea
              aria-label="Objetivo del entrenamiento"
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              disabled={!canEdit}
              rows={2}
            />
          </div>
          {canEdit && (
            <div className="md:col-span-4">
              <Button onClick={() => saveInfo.mutate()} disabled={saveInfo.isPending}>
                <Save className="mr-2 h-4 w-4" /> Guardar información
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top-level tabs: Plan y Reporte */}
      <Tabs defaultValue="plan">
        <TabsList>
          <TabsTrigger value="plan">Plan semanal</TabsTrigger>
          <TabsTrigger value="report">
            <FileBarChart className="mr-1 h-4 w-4" /> Reporte de sesiones
          </TabsTrigger>
        </TabsList>
        <TabsContent value="plan" className="mt-4">
          {failedQuery ? (
            <QueryErrorState query={failedQuery} title="No se pudo cargar la rutina" />
          ) : (
            <WeekPanel
              plan={plan}
              weekNumber={plan.current_week ?? 1}
              days={(days ?? []).filter((d) => d.week_number === 1)}
              allDays={days ?? []}
              exercises={exercises ?? []}
              sets={sets ?? []}
              canEdit={canEdit}
            />
          )}
        </TabsContent>
        <TabsContent value="report" className="mt-4">
          <SessionReport plan={plan} days={days ?? []} exercises={exercises ?? []} weeks={weeks} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
