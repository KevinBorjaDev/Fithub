import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ListChecks } from "lucide-react";
import { useEffect } from "react";

import { LoadingState } from "@/components/query-states";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { CatalogKind } from "@/features/catalogs/api";
import { CATALOGS } from "@/features/catalogs/catalogs";
import { CatalogSection } from "@/features/catalogs/components/catalog-section";
import { useAuth } from "@/hooks/use-auth";

const KINDS: CatalogKind[] = ["sports", "goals"];

/** Listas de opciones de la app. Entra quien pueda editarlas o eliminar opciones. */
export function CatalogsPage() {
  const { can, loading } = useAuth();
  const canEdit = can("catalogs.edit");
  const canDelete = can("catalogs.delete");
  const allowed = canEdit || canDelete;
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !allowed) navigate({ to: "/dashboard", replace: true });
  }, [loading, allowed, navigate]);

  if (loading || !allowed) return <LoadingState className="min-h-[50vh]" />;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:py-10">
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
              <ListChecks className="h-5 w-5 text-primary-foreground" aria-hidden />
            </div>
            <div>
              <CardTitle>Catálogos</CardTitle>
              <CardDescription>
                Las listas de opciones de la app: deportes y objetivos de los pacientes.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
      </Card>

      <Tabs defaultValue={KINDS[0]}>
        <TabsList>
          {KINDS.map((kind) => (
            <TabsTrigger key={kind} value={kind}>
              {CATALOGS[kind].title}
            </TabsTrigger>
          ))}
        </TabsList>
        {KINDS.map((kind) => (
          <TabsContent key={kind} value={kind} className="mt-4">
            <CatalogSection kind={kind} canEdit={canEdit} canDelete={canDelete} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
