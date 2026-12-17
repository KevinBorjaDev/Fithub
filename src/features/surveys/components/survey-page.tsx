import { QueryErrorState } from "@/components/query-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  completeSurvey,
  createSurvey,
  saveSurveyAnswers,
  type AnswerValue,
  type SurveyAnswers,
} from "@/features/surveys/api";
import { QuestionRow } from "@/features/surveys/components/question-row";
import { surveyKeys, useLatestSurvey, useSurveyHistory } from "@/features/surveys/queries";
import { SECTIONS } from "@/features/surveys/sections";
import { useAuth } from "@/hooks/use-auth";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, CheckCircle2, ClipboardList, Loader2, Save } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

type Answers = SurveyAnswers;

function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function SurveyPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const latestQuery = useLatestSurvey(user?.id);
  const { data: current, isLoading } = latestQuery;
  const { data: history } = useSurveyHistory(user?.id);

  // Determine active survey: if current is null, or completed_at set >30 days ago -> need new
  const now = Date.now();
  const completedAt = current?.completed_at ? new Date(current.completed_at).getTime() : null;
  const daysSinceCompletion = completedAt
    ? Math.floor((now - completedAt) / (24 * 3600 * 1000))
    : null;
  const needsNewSurvey =
    !current || (completedAt !== null && daysSinceCompletion !== null && daysSinceCompletion >= 30);
  const isLocked =
    current?.completed_at && daysSinceCompletion !== null && daysSinceCompletion < 30;
  const daysUntilNext = daysSinceCompletion !== null ? Math.max(0, 30 - daysSinceCompletion) : null;

  const [surveyId, setSurveyId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const creatingRef = useRef(false);
  const surveyIdRef = useRef<string | null>(null);
  const answersRef = useRef<Answers>({});
  const initializedRef = useRef(false);
  const debounceRefs = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const pendingRef = useRef<Set<string>>(new Set());
  const [status, setStatus] = useState<
    Record<string, "idle" | "pending" | "saving" | "saved" | "error">
  >({});
  const anySaving = useMemo(
    () => Object.values(status).some((s) => s === "saving" || s === "pending"),
    [status],
  );

  useEffect(() => {
    surveyIdRef.current = surveyId;
  }, [surveyId]);
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // Initialize local state from server
  useEffect(() => {
    if (!user) return;
    if (isLocked && current) {
      setSurveyId(current.id);
      setAnswers(current.answers ?? {});
      initializedRef.current = true;
      return;
    }
    if (needsNewSurvey && !creatingRef.current) {
      creatingRef.current = true;
      (async () => {
        let created;
        try {
          created = await createSurvey(user.id);
        } catch {
          toast.error("No se pudo iniciar la encuesta");
          return;
        } finally {
          creatingRef.current = false;
        }
        setSurveyId(created.id);
        setAnswers({});
        initializedRef.current = true;
        queryClient.invalidateQueries({ queryKey: surveyKeys.latest(user.id) });
      })();
      return;
    }
    if (current && !current.completed_at && !initializedRef.current) {
      setSurveyId(current.id);
      setAnswers(current.answers ?? {});
      initializedRef.current = true;
    }
  }, [user, current, isLocked, needsNewSurvey, queryClient]);

  const flushKey = async (key: string) => {
    // Wait until the survey row exists.
    let tries = 0;
    while (!surveyIdRef.current && tries < 50) {
      await new Promise((r) => setTimeout(r, 100));
      tries++;
    }
    if (!surveyIdRef.current) {
      setStatus((s) => ({ ...s, [key]: "error" }));
      return;
    }
    setStatus((s) => ({ ...s, [key]: "saving" }));
    const snapshot = answersRef.current;
    try {
      await saveSurveyAnswers(surveyIdRef.current, snapshot);
    } catch {
      setStatus((s) => ({ ...s, [key]: "error" }));
      toast.error("Error al guardar");
      return;
    }
    pendingRef.current.delete(key);
    setStatus((s) => ({ ...s, [key]: "saved" }));
    setLastSavedAt(new Date());
  };

  const scheduleSave = (key: string) => {
    pendingRef.current.add(key);
    setStatus((s) => ({ ...s, [key]: "pending" }));
    if (debounceRefs.current[key]) clearTimeout(debounceRefs.current[key]);
    debounceRefs.current[key] = setTimeout(() => flushKey(key), 700);
  };

  const updateAnswer = (key: string, patch: Partial<AnswerValue>) => {
    setAnswers((prev) => {
      const next = { ...prev, [key]: { ...prev[key], ...patch } };
      answersRef.current = next;
      return next;
    });
    scheduleSave(key);
  };

  const saveSection = async () => {
    // Flush any pending debounced saves immediately.
    const keys = Array.from(pendingRef.current);
    keys.forEach((k) => {
      if (debounceRefs.current[k]) clearTimeout(debounceRefs.current[k]);
    });
    if (keys.length === 0) {
      toast.success("Sin cambios pendientes");
      return;
    }
    for (const k of keys) await flushKey(k);
    toast.success("Sección guardada");
  };

  const submitSurvey = async () => {
    if (!surveyIdRef.current) return;
    // Flush any pending debounced writes before locking the survey.
    const keys = Array.from(pendingRef.current);
    keys.forEach((k) => {
      if (debounceRefs.current[k]) clearTimeout(debounceRefs.current[k]);
    });
    for (const k of keys) await flushKey(k);
    try {
      await completeSurvey(surveyIdRef.current!, answersRef.current);
    } catch {
      toast.error("Error al finalizar la encuesta");
      return;
    }
    toast.success("¡Encuesta enviada! Podrás completar la siguiente en 30 días.");
    initializedRef.current = false;
    queryClient.invalidateQueries({ queryKey: surveyKeys.all });
  };

  const totalQuestions = useMemo(() => SECTIONS.reduce((n, s) => n + s.questions.length, 0), []);
  const answeredCount = useMemo(
    () =>
      SECTIONS.reduce((n, s) => {
        return (
          n +
          s.questions.filter((q) => {
            const a = answers[q.key];
            if (!a) return false;
            if (q.commentOnly) return !!(a.comment && a.comment.trim());
            return a.value !== undefined && a.value !== "" && a.value !== null;
          }).length
        );
      }, 0),
    [answers],
  );

  const missingBySection = useMemo(() => {
    return SECTIONS.map((s) => {
      const missing = s.questions.filter((q) => {
        const a = answers[q.key];
        if (!a) return true;
        if (q.commentOnly) return !(a.comment && a.comment.trim());
        return a.value === undefined || a.value === "" || a.value === null;
      });
      return { section: s, missing };
    });
  }, [answers]);
  const totalMissing = missingBySection.reduce((n, x) => n + x.missing.length, 0);
  const canSubmit = totalMissing === 0;

  const handleSubmit = async () => {
    if (!canSubmit) {
      toast.error(`Faltan ${totalMissing} respuesta${totalMissing === 1 ? "" : "s"} por completar`);
      return;
    }
    await submitSurvey();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Button asChild variant="ghost" size="sm">
          <Link to="/dashboard">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Volver al panel
          </Link>
        </Button>
        {anySaving ? (
          <div className="text-xs text-muted-foreground flex items-center gap-2">
            <Loader2 className="h-3 w-3 animate-spin" /> Guardando…
          </div>
        ) : lastSavedAt ? (
          <div className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3" />
            Guardado{" "}
            {lastSavedAt.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })}
          </div>
        ) : null}
      </div>

      <Card style={{ boxShadow: "var(--shadow-elegant)" }}>
        <CardContent className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-4">
          <div
            className="h-14 w-14 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: "var(--gradient-primary)", boxShadow: "var(--shadow-glow)" }}
          >
            <ClipboardList className="h-7 w-7 text-primary-foreground" />
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-semibold text-foreground">
              Encuesta mensual de seguimiento
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Ayúdanos a ajustar tu plan respondiendo estas preguntas. Tus respuestas se guardan
              automáticamente.
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Avance</div>
            <div className="text-2xl font-semibold text-primary">
              {answeredCount}/{totalQuestions}
            </div>
          </div>
        </CardContent>
      </Card>

      {isLocked && current?.completed_at && (
        <Card className="border-emerald-500/50 bg-emerald-500/10">
          <CardContent className="p-5 flex items-start gap-4">
            <CheckCircle2 className="h-6 w-6 text-emerald-500 shrink-0" />
            <div className="flex-1">
              <div className="font-semibold text-foreground">
                Encuesta enviada el {formatDate(current.completed_at)}
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                Podrás completar tu próxima encuesta en {daysUntilNext} día
                {daysUntilNext === 1 ? "" : "s"}. Puedes revisar tus respuestas a continuación.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {latestQuery.isError ? (
        <QueryErrorState query={latestQuery} title="No se pudo cargar la encuesta" />
      ) : isLoading || !surveyId ? (
        <Card>
          <CardContent className="p-10 text-center text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
            Preparando encuesta…
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue={SECTIONS[0].id} className="space-y-4">
          <TabsList className="w-full grid grid-cols-1 sm:grid-cols-3 h-auto">
            {SECTIONS.map((s) => (
              <TabsTrigger key={s.id} value={s.id} className="py-2.5">
                <s.icon className="h-4 w-4 mr-2" />
                <span className="truncate">{s.title}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          {SECTIONS.map((section) => (
            <TabsContent key={section.id} value={section.id} className="space-y-4">
              <Card style={{ borderColor: section.color }}>
                <CardHeader className="border-b" style={{ background: `${section.color}12` }}>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <section.icon className="h-5 w-5" style={{ color: section.color }} />
                    {section.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y">
                    {section.questions.map((q, idx) => (
                      <QuestionRow
                        key={q.key}
                        index={idx + 1}
                        question={q}
                        answer={answers[q.key] ?? {}}
                        disabled={!!isLocked}
                        accent={section.color}
                        status={status[q.key] ?? (answers[q.key] ? "saved" : "idle")}
                        onChange={(patch) => updateAnswer(q.key, patch)}
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>

              {!isLocked && (
                <div className="flex items-center justify-end gap-3">
                  <Button variant="outline" onClick={saveSection} disabled={anySaving}>
                    <Save className="h-4 w-4 mr-2" />
                    Guardar sección
                  </Button>
                </div>
              )}
            </TabsContent>
          ))}

          {!isLocked && (
            <Card>
              <CardContent className="p-5 space-y-3">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="text-sm text-muted-foreground">
                    {canSubmit
                      ? "Todo listo. Envía tu encuesta para que el nutricionista pueda revisarla."
                      : `Faltan ${totalMissing} respuesta${totalMissing === 1 ? "" : "s"} por completar antes de enviar.`}
                  </div>
                  <Button onClick={handleSubmit} disabled={anySaving || !canSubmit}>
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Enviar encuesta
                  </Button>
                </div>
                {!canSubmit && (
                  <div className="text-xs text-muted-foreground space-y-1 border-t pt-3">
                    {missingBySection
                      .filter((x) => x.missing.length > 0)
                      .map((x) => (
                        <div key={x.section.id}>
                          <span className="font-medium text-foreground">{x.section.title}:</span>{" "}
                          {x.missing.length} pendiente{x.missing.length === 1 ? "" : "s"}
                        </div>
                      ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </Tabs>
      )}

      {history && history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <CalendarDays className="h-4 w-4" />
              Historial de encuestas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {history.map((h) => (
                <li key={h.id} className="text-sm text-muted-foreground flex items-center gap-2">
                  <Badge variant="outline">{formatDate(h.completed_at)}</Badge>
                  <span>Encuesta completada</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
