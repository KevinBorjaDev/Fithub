import { Button } from "@/components/ui/button";
import { type DocCategory } from "@/features/documents/api";
import { CategoryCard } from "@/features/documents/components/category-card";
import { CategoryDetail } from "@/features/documents/components/category-detail";
import { CATEGORIES, MAX_MB } from "@/features/documents/constants";
import { useAuth } from "@/hooks/use-auth";
import { getRouteApi, Link } from "@tanstack/react-router";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useState } from "react";

const routeApi = getRouteApi("/_authenticated/documents");

export function DocumentsPage() {
  const { user, can, loading } = useAuth();
  const canView = can("documents.view");
  const canEdit = can("documents.edit");
  const canDelete = can("documents.delete");
  const { patient: patientParam } = routeApi.useSearch();
  const targetUserId = canView && patientParam ? patientParam : (user?.id ?? null);
  const isOwner = !patientParam || patientParam === user?.id;
  const [openCategory, setOpenCategory] = useState<DocCategory | null>(null);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10 space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <Link
            to="/dashboard"
            className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
          >
            <ArrowLeft className="h-3 w-3" /> Volver al panel
          </Link>
          <h1 className="text-2xl sm:text-3xl font-semibold text-foreground mt-1">Documentos</h1>
          <p className="text-sm text-muted-foreground">
            Sube tus documentos por categoría. Formatos: PDF, Word, PowerPoint, Excel, ZIP (máx.{" "}
            {MAX_MB} MB).
            {canEdit && " Como administrador puedes editar los comentarios del nutricionista."}
          </p>
        </div>
        {openCategory && (
          <Button variant="outline" onClick={() => setOpenCategory(null)}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Volver a categorías
          </Button>
        )}
      </div>

      {canView && patientParam && patientParam !== user?.id && (
        <div className="rounded-md border border-primary/40 bg-primary/5 text-sm px-4 py-2">
          Estás viendo los documentos de otro paciente como nutricionista.
        </div>
      )}
      {!openCategory ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {CATEGORIES.map((c) => (
            <CategoryCard
              key={c.key}
              category={c}
              userId={targetUserId!}
              onOpen={() => setOpenCategory(c.key)}
            />
          ))}
        </div>
      ) : (
        <CategoryDetail
          category={CATEGORIES.find((c) => c.key === openCategory)!}
          userId={targetUserId!}
          canEdit={canEdit}
          canDelete={canDelete}
          isOwner={isOwner}
        />
      )}
    </div>
  );
}
