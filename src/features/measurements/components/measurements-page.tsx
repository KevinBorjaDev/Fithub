import { LoadingState, QueryErrorState } from "@/components/query-states";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createMeasurement, deleteMeasurement } from "@/features/measurements/api";
import { bmiDiagnosis, calcBMI, Row } from "@/features/measurements/calculations";
import { ChartsView } from "@/features/measurements/components/charts-view";
import { ComparativeView } from "@/features/measurements/components/comparative-view";
import { MeasurementEditor } from "@/features/measurements/components/measurement-editor";
import { measurementKeys, useMeasurements } from "@/features/measurements/queries";
import { todayISO } from "@/features/measurements/utils";
import { usePatient } from "@/features/patients/queries";
import { useAuth } from "@/hooks/use-auth";
import { formatDateShort } from "@/lib/dates";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ClipboardList,
  LineChart as LineChartIcon,
  Loader2,
  Plus,
  Ruler,
  Table as TableIcon,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

const routeApi = getRouteApi("/_authenticated/measurements");

export function MeasurementsPage() {
  const { user, can } = useAuth();
  const canView = can("measurements.view");
  const canEditReferences = can("measurements.edit");
  const canDeleteReferences = can("measurements.delete");
  const qc = useQueryClient();
  const { patient: patientParam } = routeApi.useSearch();
  const targetUserId = canView && patientParam ? patientParam : (user?.id ?? null);
  // Cada paciente gestiona sus propias medidas; el personal, según sus permisos.
  const isOwner = targetUserId === user?.id;
  const canEditRows = isOwner || canEditReferences;
  const canDeleteRows = isOwner || canDeleteReferences;

  const rowsQuery = useMeasurements(targetUserId);
  const { data: rows = [], isLoading } = rowsQuery;

  const { data: patient } = usePatient(targetUserId);

  const [openId, setOpenId] = useState<string | null>(null);
  const openRow = useMemo(() => rows.find((r) => r.id === openId) ?? null, [rows, openId]);

  const createMut = useMutation({
    mutationFn: async () => {
      if (!targetUserId) throw new Error("Sin sesión");
      return createMeasurement(targetUserId, todayISO());
    },
    onSuccess: (r) => {
      qc.setQueryData<Row[]>(measurementKeys.list(targetUserId!), (old) => [r, ...(old ?? [])]);
      setOpenId(r.id);
      toast.success("Registro creado");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      await deleteMeasurement(id);
      return id;
    },
    onSuccess: (id) => {
      qc.setQueryData<Row[]>(measurementKeys.list(targetUserId!), (old) =>
        (old ?? []).filter((r) => r.id !== id),
      );
      if (openId === id) setOpenId(null);
      toast.success("Registro eliminado");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <Link
            to="/dashboard"
            className="mb-2 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Volver al panel
          </Link>
          <h1 className="flex items-center gap-3 text-2xl font-semibold md:text-3xl">
            <Ruler className="h-7 w-7 text-primary" /> Medidas antropométricas
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Registra tus medidas por fecha y visualiza tu progreso.
          </p>
        </div>
      </div>

      <Tabs defaultValue="medidas" className="w-full">
        <TabsList>
          <TabsTrigger value="medidas" className="gap-2">
            <ClipboardList className="h-4 w-4" /> Medidas
          </TabsTrigger>
          <TabsTrigger value="graficas" className="gap-2">
            <LineChartIcon className="h-4 w-4" /> Gráficas antropométricas
          </TabsTrigger>
          <TabsTrigger value="comparativo" className="gap-2">
            <TableIcon className="h-4 w-4" /> Cuadro comparativo
          </TabsTrigger>
        </TabsList>

        <TabsContent value="medidas" className="mt-6 space-y-6">
          <div className="flex justify-end">
            {canEditRows && (
              <Button onClick={() => createMut.mutate()} disabled={createMut.isPending}>
                {createMut.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="mr-2 h-4 w-4" />
                )}
                Nuevo registro
              </Button>
            )}
          </div>

          {rowsQuery.isError ? (
            <QueryErrorState query={rowsQuery} />
          ) : isLoading ? (
            <LoadingState />
          ) : rows.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-muted-foreground">
                Aún no hay registros.{canEditRows && " Crea el primero."}
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3">
              {rows.map((r) => {
                const bmi = calcBMI(r.weight_kg, r.height_cm);
                const dx = bmiDiagnosis(bmi);
                return (
                  <Card
                    key={r.id}
                    className={`cursor-pointer transition hover:border-primary/50 ${openId === r.id ? "border-primary" : ""}`}
                    onClick={() => setOpenId(openId === r.id ? null : r.id)}
                  >
                    <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <Badge variant="outline">{formatDateShort(r.measurement_date)}</Badge>
                        {r.weight_kg != null && (
                          <span className="text-sm">
                            Peso: <b>{r.weight_kg} kg</b>
                          </span>
                        )}
                        {bmi != null && (
                          <span className="text-sm">
                            IMC: <b>{bmi.toFixed(1)}</b>
                          </span>
                        )}
                        {dx && (
                          <Badge variant="outline" className={dx.tone}>
                            {dx.label}
                          </Badge>
                        )}
                      </div>
                      {canDeleteRows && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label="Eliminar medición"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                            <AlertDialogHeader>
                              <AlertDialogTitle>¿Eliminar este registro?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Esta acción no se puede deshacer.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={() => deleteMut.mutate(r.id)}>
                                Eliminar
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {openRow && (
            <MeasurementEditor
              key={openRow.id}
              row={openRow}
              canEdit={canEditRows}
              canEditReferences={canEditReferences}
              canDeleteReferences={canDeleteReferences}
              targetUserId={targetUserId!}
            />
          )}
        </TabsContent>

        <TabsContent value="graficas" className="mt-6">
          <ChartsView rows={rows} />
        </TabsContent>

        <TabsContent value="comparativo" className="mt-6">
          <ComparativeView rows={rows} patient={patient ?? null} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
