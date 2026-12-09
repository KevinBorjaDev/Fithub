import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  createTrainingDay,
  type TrainingDay,
  type TrainingExercise,
  type TrainingPlan,
  type TrainingSet,
} from "@/features/training/api";
import { DayPanel } from "@/features/training/components/day-panel";
import { trainingKeys } from "@/features/training/queries";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function WeekPanel({
  plan,
  weekNumber,
  days,
  allDays,
  exercises,
  sets,
  isAdmin,
}: {
  plan: TrainingPlan;
  weekNumber: number;
  days: TrainingDay[];
  allDays: TrainingDay[];
  exercises: TrainingExercise[];
  sets: TrainingSet[];
  isAdmin: boolean;
}) {
  const qc = useQueryClient();
  const daysPerWeek = Math.min(7, Math.max(1, plan.days_per_week ?? 7));
  const dayNumbers = Array.from({ length: daysPerWeek }, (_, i) => i + 1);
  const [activeDay, setActiveDay] = useState("1");

  const createDay = useMutation({
    mutationFn: (dayNumber: number) =>
      createTrainingDay({ planId: plan.id, weekNumber, dayNumber }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: trainingKeys.days(plan.id) });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Tabs value={activeDay} onValueChange={setActiveDay}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabsList className="flex flex-wrap h-auto">
          {dayNumbers.map((n) => (
            <TabsTrigger key={n} value={String(n)}>
              Día {n}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {dayNumbers.map((n) => {
        const day = days.find((d) => d.day_number === n);
        return (
          <TabsContent key={n} value={String(n)} className="mt-4">
            {!day ? (
              <Card>
                <CardContent className="py-8 text-center space-y-3">
                  <p className="text-sm text-muted-foreground">Día {n} sin planificar.</p>
                  {isAdmin && (
                    <Button onClick={() => createDay.mutate(n)} disabled={createDay.isPending}>
                      <Plus className="mr-2 h-4 w-4" /> Crear día {n}
                    </Button>
                  )}
                </CardContent>
              </Card>
            ) : (
              <DayPanel
                plan={plan}
                day={day}
                allDays={allDays}
                exercises={exercises.filter((e) => e.day_id === day.id)}
                allExercises={exercises}
                sets={sets}
                isAdmin={isAdmin}
              />
            )}
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
