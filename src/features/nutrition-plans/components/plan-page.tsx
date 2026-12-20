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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { deletePlan, uploadPlan } from "@/features/nutrition-plans/api";
import { nutritionPlanKeys, useCurrentPlan } from "@/features/nutrition-plans/queries";
import { usePatient, usePatients } from "@/features/patients/queries";
import { useAuth } from "@/hooks/use-auth";
import { BUCKETS, useSignedUrl } from "@/integrations/supabase/storage";
import { formatDateShort } from "@/lib/dates";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  CalendarDays,
  Download,
  FileText,
  Loader2,
  Maximize2,
  Salad,
  Trash2,
  Upload,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

const routeApi = getRouteApi("/_authenticated/plan");

export function PlanPage() {
  const { user, can, loading } = useAuth();
  const canView = can("nutrition_plans.view");
  const canEdit = can("nutrition_plans.edit");
  const canDelete = can("nutrition_plans.delete");
  const qc = useQueryClient();
  const { patient: patientParam } = routeApi.useSearch();
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(patientParam ?? null);
  useEffect(() => {
    if (patientParam) setSelectedPatientId(patientParam);
  }, [patientParam]);

  const targetUserId = canView ? selectedPatientId : (user?.id ?? null);

  // Admin: list of patients
  const { data: patients } = usePatients({ enabled: canView });

  // Auto-select own profile for patients; for admins keep manual selection
  useEffect(() => {
    if (!canView && user?.id) setSelectedPatientId(user.id);
  }, [canView, user?.id]);

  // Ficha del paciente elegido (fechas del programa)
  const { data: patient } = usePatient(targetUserId);

  // Current plan (latest)
  const planQuery = useCurrentPlan(targetUserId);
  const { data: plan, isLoading: planLoading } = planQuery;

  // Signed URL for the PDF (for embed + download)
  const { data: signedUrl } = useSignedUrl(BUCKETS.nutritionPlans, plan?.storage_path);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const viewerRef = useRef<HTMLDivElement>(null);

  const deleteMut = useMutation({
    mutationFn: async () => {
      if (plan) await deletePlan(plan);
    },
    onSuccess: () => {
      toast.success("Plan eliminado");
      qc.invalidateQueries({ queryKey: nutritionPlanKeys.all });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !targetUserId || !user) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Solo se permite formato PDF.");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      toast.error("El archivo no debe superar los 25 MB.");
      return;
    }
    setUploading(true);
    try {
      await uploadPlan({ userId: targetUserId, file, uploadedBy: user.id, current: plan ?? null });
      toast.success("Plan nutricional subido");
      qc.invalidateQueries({ queryKey: nutritionPlanKeys.all });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al subir");
    } finally {
      setUploading(false);
    }
  }

  async function handleDownload() {
    if (!signedUrl || !plan) return;
    try {
      const res = await fetch(signedUrl);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = plan.original_filename || "plan-nutricional.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("No se pudo descargar el archivo");
    }
  }

  function toggleFullscreen() {
    const el = viewerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) el.requestFullscreen?.();
    else document.exitFullscreen?.();
  }

  const startDate = patient?.program_start_date ?? null;
  const endDate = patient?.program_end_date ?? null;

  const patientOptions = useMemo(
    () =>
      (patients ?? []).map((p) => ({
        value: p.id,
        label: p.full_name || p.email || p.id.slice(0, 8),
      })),
    [patients],
  );

  if (loading) {
    return <LoadingState />;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:py-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to="/dashboard"
            className="mb-2 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Volver al panel
          </Link>
          <h1 className="flex items-center gap-3 text-2xl font-semibold md:text-3xl">
            <Salad className="h-7 w-7 text-primary" /> Plan nutricional
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {canEdit
              ? "Sube o reemplaza el plan nutricional actual del paciente."
              : "Consulta tu plan nutricional actualizado."}
          </p>
        </div>

        {canView && (
          <div className="min-w-[260px] space-y-1.5">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">
              Paciente
            </Label>
            <Select
              value={selectedPatientId ?? undefined}
              onValueChange={(v) => setSelectedPatientId(v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar paciente" />
              </SelectTrigger>
              <SelectContent>
                {patientOptions.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {/* Program dates */}
      <Card className="mb-6" style={{ boxShadow: "var(--shadow-elegant)" }}>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-lg"
              style={{ background: "var(--gradient-primary)" }}
            >
              <CalendarDays className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Programa nutricional
              </div>
              <div className="text-sm text-foreground">
                {canView && patient?.full_name && (
                  <span className="mr-3 font-medium">{patient.full_name}</span>
                )}
                <span className="text-muted-foreground">Inicio: </span>
                <span className="font-semibold">{formatDateShort(startDate)}</span>
                <span className="mx-2 text-muted-foreground">·</span>
                <span className="text-muted-foreground">Término: </span>
                <span className="font-semibold">{formatDateShort(endDate)}</span>
              </div>
            </div>
          </div>

          {plan && (
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="gap-1">
                <FileText className="h-3 w-3" />
                Actualizado el {formatDateShort(plan.updated_at.slice(0, 10))}
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Admin controls */}
      {(canEdit || canDelete) && targetUserId && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={handleUpload}
          />
          {canEdit && (
            <Button onClick={() => fileInputRef.current?.click()} disabled={uploading}>
              {uploading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Upload className="mr-2 h-4 w-4" />
              )}
              {plan ? "Reemplazar plan (PDF)" : "Subir plan (PDF)"}
            </Button>
          )}
          {plan && canDelete && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button aria-label="Eliminar plan" variant="outline" size="icon">
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Eliminar el plan actual?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Se eliminará el archivo PDF del paciente. Esta acción no se puede deshacer.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={() => deleteMut.mutate()}>Eliminar</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      )}

      {/* Viewer */}
      {!targetUserId ? (
        <Card>
          <CardContent className="py-16 text-center text-muted-foreground">
            Selecciona un paciente para ver o subir su plan nutricional.
          </CardContent>
        </Card>
      ) : planQuery.isError ? (
        <QueryErrorState query={planQuery} />
      ) : planLoading ? (
        <LoadingState />
      ) : !plan ? (
        <Card>
          <CardContent className="py-16 text-center text-muted-foreground">
            {canView
              ? "Este paciente aún no tiene un plan nutricional cargado."
              : "Tu nutricionista aún no ha subido tu plan nutricional. Vuelve pronto."}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="truncate text-sm text-muted-foreground">
              <FileText className="mr-1 inline h-4 w-4 align-text-bottom" />
              {plan.original_filename}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={toggleFullscreen}>
                <Maximize2 className="mr-2 h-4 w-4" /> Pantalla completa
              </Button>
              <Button size="sm" onClick={handleDownload} disabled={!signedUrl}>
                <Download className="mr-2 h-4 w-4" /> Descargar PDF
              </Button>
            </div>
          </div>

          <div
            ref={viewerRef}
            className="w-full overflow-hidden rounded-lg border bg-background"
            style={{ height: "calc(100vh - 260px)", minHeight: "70vh" }}
          >
            {signedUrl ? (
              <iframe
                title="Plan nutricional"
                src={`${signedUrl}#toolbar=1&navpanes=0&view=FitH`}
                className="h-full w-full"
                style={{ border: 0 }}
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
