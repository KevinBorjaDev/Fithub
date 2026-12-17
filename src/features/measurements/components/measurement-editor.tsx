import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { updateMeasurement } from "@/features/measurements/api";
import {
  PERIMETERS,
  Row,
  SKINFOLDS,
  Sex,
  bmiDiagnosis,
  calcBMI,
  faulkner,
  jacksonPollock,
  sumSkinfolds,
} from "@/features/measurements/calculations";
import { FieldRefThumb, MeasurementRef } from "@/features/measurements/components/field-ref-thumb";
import { measurementKeys, useMeasurementReferences } from "@/features/measurements/queries";
import { formatDateShort } from "@/lib/dates";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Pencil, Save, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function MeasurementEditor({
  row,
  canEdit,
  canEditReferences,
  canDeleteReferences,
  targetUserId,
}: {
  row: Row;
  /** Modificar este registro (el propio paciente o quien puede editar mediciones). */
  canEdit: boolean;
  canEditReferences: boolean;
  canDeleteReferences: boolean;
  targetUserId: string;
}) {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Row>(row);
  const [editingDate, setEditingDate] = useState(false);
  const [newDate, setNewDate] = useState(row.measurement_date);
  const { data: refMap } = useMeasurementReferences();

  const bmi = calcBMI(draft.weight_kg, draft.height_cm);
  const dx = bmiDiagnosis(bmi);
  const sumP = sumSkinfolds(draft);
  const fat = faulkner(draft);
  const jp = jacksonPollock(draft);

  const saveMut = useMutation({
    mutationFn: (patch: Partial<Row>) => updateMeasurement(row.id, patch),
    onSuccess: (r) => {
      qc.setQueryData<Row[]>(measurementKeys.list(targetUserId), (old) =>
        (old ?? []).map((x) => (x.id === r.id ? r : x)),
      );
      toast.success("Guardado");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function setNum(key: keyof Row, val: string) {
    const n = val === "" ? null : Number(val);
    setDraft({ ...draft, [key]: n !== null && Number.isFinite(n) ? n : null });
  }

  function saveAll() {
    const { id, user_id, created_at, updated_at, ...patch } = draft;
    void id;
    void user_id;
    void created_at;
    void updated_at;
    saveMut.mutate(patch);
  }

  function saveDate() {
    saveMut.mutate({ measurement_date: newDate });
    setEditingDate(false);
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-3">
        <div className="flex items-center gap-2">
          {editingDate ? (
            <>
              <Input
                aria-label="Nueva fecha"
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-auto"
              />
              <Button size="sm" onClick={saveDate}>
                <Save className="mr-1 h-4 w-4" />
                Guardar
              </Button>
              <Button
                aria-label="Cancelar cambio de fecha"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setEditingDate(false);
                  setNewDate(row.measurement_date);
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <CardTitle className="text-lg">{formatDateShort(draft.measurement_date)}</CardTitle>
              {canEdit && (
                <Button size="sm" variant="ghost" onClick={() => setEditingDate(true)}>
                  <Pencil className="h-4 w-4" /> Cambiar fecha
                </Button>
              )}
            </>
          )}
        </div>
        {canEdit && (
          <Button onClick={saveAll} disabled={saveMut.isPending}>
            {saveMut.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Guardar todo
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="generales">
          <TabsList>
            <TabsTrigger value="generales">Datos generales</TabsTrigger>
            <TabsTrigger value="perimetros">Perímetros</TabsTrigger>
            <TabsTrigger value="pliegues">Pliegues</TabsTrigger>
          </TabsList>

          <TabsContent value="generales" className="mt-4">
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Sexo</Label>
                  <Select
                    value={draft.sex ?? undefined}
                    disabled={!canEdit}
                    onValueChange={(v) => setDraft({ ...draft, sex: v as Sex })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccionar" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hombre">Hombre</SelectItem>
                      <SelectItem value="mujer">Mujer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <NumField
                  disabled={!canEdit}
                  label="Edad (años)"
                  value={draft.age}
                  onChange={(v) => setNum("age", v)}
                />
                <NumFieldWithRef
                  disabled={!canEdit}
                  fieldKey="weight_kg"
                  label="Peso (kg)"
                  value={draft.weight_kg}
                  onChange={(v) => setNum("weight_kg", v)}
                  step="0.1"
                  canEditReferences={canEditReferences}
                  canDeleteReferences={canDeleteReferences}
                  refMap={refMap}
                />
                <NumFieldWithRef
                  disabled={!canEdit}
                  fieldKey="height_cm"
                  label="Talla (cm)"
                  value={draft.height_cm}
                  onChange={(v) => setNum("height_cm", v)}
                  step="0.1"
                  canEditReferences={canEditReferences}
                  canDeleteReferences={canDeleteReferences}
                  refMap={refMap}
                />
                <div className="space-y-1.5">
                  <Label>IMC (auto)</Label>
                  <div className="flex h-10 items-center rounded-md border bg-muted/40 px-3 text-sm">
                    {bmi != null ? bmi.toFixed(1) : "—"}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Diagnóstico IMC</Label>
                  <FieldRefThumb
                    fieldKey="bmi_diagnosis"
                    label="Diagnóstico IMC"
                    canEditReferences={canEditReferences}
                    canDeleteReferences={canDeleteReferences}
                    refMap={refMap}
                  />
                  <div className="flex h-10 items-center rounded-md border bg-muted/40 px-3 text-sm">
                    {dx ? (
                      <Badge variant="outline" className={dx.tone}>
                        {dx.label}
                      </Badge>
                    ) : (
                      "—"
                    )}
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="perimetros" className="mt-4">
            <div>
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                {PERIMETERS.map((p) => (
                  <NumFieldWithRef
                    disabled={!canEdit}
                    key={p.key}
                    fieldKey={p.key as string}
                    label={`${p.label} (cm)`}
                    value={draft[p.key] as number | null}
                    onChange={(v) => setNum(p.key, v)}
                    step="0.1"
                    canEditReferences={canEditReferences}
                    canDeleteReferences={canDeleteReferences}
                    refMap={refMap}
                  />
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="pliegues" className="mt-4">
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                {SKINFOLDS.map((s) => (
                  <NumFieldWithRef
                    disabled={!canEdit}
                    key={s.key}
                    fieldKey={s.key as string}
                    label={`${s.label} (mm)`}
                    value={draft[s.key] as number | null}
                    onChange={(v) => setNum(s.key, v)}
                    step="0.1"
                    canEditReferences={canEditReferences}
                    canDeleteReferences={canDeleteReferences}
                    refMap={refMap}
                  />
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <StatBox
                  label="Sumatoria de pliegues"
                  value={sumP > 0 ? sumP.toFixed(1) + " mm" : "—"}
                />
                <StatBox
                  label="Masa grasa (Faulkner)"
                  value={fat != null ? fat.toFixed(2) + " %" : "—"}
                />
                <StatBox label="% grasa (J&P 7)" value={jp != null ? jp.toFixed(2) + " %" : "—"} />
              </div>
              <p className="text-xs text-muted-foreground">
                Faulkner usa tríceps + abdominal + suprailíaco + supraescapular. J&P 7 requiere
                sexo, edad y los 7 pliegues (tríceps, abdominal, cuádriceps, pectoral, axilar,
                supraespinal, supraescapular).
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function NumField({
  label,
  value,
  onChange,
  step,
  disabled,
}: {
  label: string;
  value: number | null;
  onChange: (v: string) => void;
  step?: string;
  disabled: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input
        aria-label={label}
        type="number"
        inputMode="decimal"
        step={step ?? "1"}
        disabled={disabled}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function NumFieldWithRef({
  fieldKey,
  label,
  value,
  onChange,
  step,
  disabled,
  canEditReferences,
  canDeleteReferences,
  refMap,
}: {
  fieldKey: string;
  label: string;
  value: number | null;
  onChange: (v: string) => void;
  step?: string;
  disabled: boolean;
  canEditReferences: boolean;
  canDeleteReferences: boolean;
  refMap: Map<string, MeasurementRef> | undefined;
}) {
  return (
    <div className="space-y-1.5">
      <FieldRefThumb
        fieldKey={fieldKey}
        label={label}
        canEditReferences={canEditReferences}
        canDeleteReferences={canDeleteReferences}
        refMap={refMap}
      />
      <Label>{label}</Label>
      <Input
        aria-label={label}
        type="number"
        inputMode="decimal"
        step={step ?? "1"}
        disabled={disabled}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-muted/40 p-3">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-1 text-lg font-semibold">{value}</div>
    </div>
  );
}
