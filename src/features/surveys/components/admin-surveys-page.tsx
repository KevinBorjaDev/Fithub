import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useProfiles } from "@/features/profiles/queries";
import {
  PatientRow,
  SurveyDetailDialog,
  SurveyRow,
} from "@/features/surveys/components/survey-detail-dialog";
import { useAllCompletedSurveys } from "@/features/surveys/queries";
import { useAuth } from "@/hooks/use-auth";
import { Link, useNavigate } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { ArrowLeft, CalendarDays, ClipboardList, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

export function AdminSurveysPage() {
  const { isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [openSurvey, setOpenSurvey] = useState<{ patient: PatientRow; survey: SurveyRow } | null>(
    null,
  );

  useEffect(() => {
    if (!loading && !isAdmin) navigate({ to: "/dashboard", replace: true });
  }, [loading, isAdmin, navigate]);

  const { data: patients } = useProfiles({ enabled: isAdmin });
  const { data: surveys } = useAllCompletedSurveys({ enabled: isAdmin });

  const byUser = useMemo(() => {
    const m = new Map<string, SurveyRow[]>();
    for (const s of surveys ?? []) {
      if (!m.has(s.user_id)) m.set(s.user_id, []);
      m.get(s.user_id)!.push(s);
    }
    return m;
  }, [surveys]);

  const filtered = useMemo(() => {
    if (!patients) return [];
    const q = search.trim().toLowerCase();
    const list = q
      ? patients.filter(
          (p) =>
            (p.full_name ?? "").toLowerCase().includes(q) ||
            (p.email ?? "").toLowerCase().includes(q) ||
            (p.sport ?? "").toLowerCase().includes(q),
        )
      : patients;
    return list.filter((p) => (byUser.get(p.id)?.length ?? 0) > 0 || !q);
  }, [patients, byUser, search]);

  if (loading) {
    return (
      <div className="min-h-[40vh] flex items-center justify-center text-sm text-muted-foreground">
        Cargando…
      </div>
    );
  }
  if (!isAdmin) return null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Button asChild variant="ghost" size="sm">
          <Link to="/admin">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Volver al panel
          </Link>
        </Button>
      </div>

      <Card style={{ boxShadow: "var(--shadow-elegant)" }}>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div
              className="h-10 w-10 rounded-lg flex items-center justify-center"
              style={{ background: "var(--gradient-primary)" }}
            >
              <ClipboardList className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <CardTitle>Encuestas mensuales</CardTitle>
              <CardDescription>
                Historial de encuestas enviadas por cada paciente. Selecciona una fecha para ver
                todas las respuestas.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="relative w-full sm:w-80 mb-4">
            <Search className="h-4 w-4 absolute left-2 top-2.5 text-muted-foreground" />
            <Input
              placeholder="Buscar paciente…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>
          {filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">Sin resultados.</p>
          ) : (
            <div className="divide-y divide-border">
              {filtered.map((p) => {
                const list = byUser.get(p.id) ?? [];
                return (
                  <div key={p.id} className="py-4 flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={p.avatar_url ?? undefined} />
                        <AvatarFallback>
                          {(p.full_name ?? p.email ?? "?").slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="font-medium truncate">{p.full_name ?? "Sin nombre"}</div>
                        <div className="text-xs text-muted-foreground truncate">{p.email}</div>
                      </div>
                    </div>
                    <div className="flex-1 flex flex-wrap gap-2">
                      {list.length === 0 ? (
                        <Badge variant="outline" className="text-[11px]">
                          Sin encuestas
                        </Badge>
                      ) : (
                        list.map((s) => (
                          <Button
                            key={s.id}
                            size="sm"
                            variant="outline"
                            onClick={() => setOpenSurvey({ patient: p, survey: s })}
                          >
                            <CalendarDays className="h-3.5 w-3.5 mr-1.5" />
                            {format(parseISO(s.completed_at!), "d MMM yyyy", { locale: es })}
                          </Button>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <SurveyDetailDialog data={openSurvey} onClose={() => setOpenSurvey(null)} />
    </div>
  );
}
