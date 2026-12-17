import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MaterialsSection } from "@/features/program/components/materials-section";
import { ResourceSection } from "@/features/program/components/resource-section";
import { SocialSection } from "@/features/program/components/social-section";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  BookOpen,
  FlaskConical,
  GraduationCap,
  Loader2,
  Search,
  Share2,
} from "lucide-react";
import { useState } from "react";

export function ProgramPage() {
  const { can, loading } = useAuth();
  const canEdit = can("library.edit");
  const canDelete = can("library.delete");
  const [search, setSearch] = useState("");

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10 space-y-6">
      <div>
        <Link
          to="/dashboard"
          className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
        >
          <ArrowLeft className="h-3 w-3" /> Volver al panel
        </Link>
        <h1 className="text-2xl sm:text-3xl font-semibold text-foreground mt-1">
          Biblioteca del programa
        </h1>
        <p className="text-sm text-muted-foreground">
          Guías, materiales educativos, artículos científicos y contenido de redes sociales.
          {canEdit && " Como administrador puedes agregar y organizar el contenido."}
        </p>
      </div>

      <div className="relative">
        <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por título, tema, palabras clave, archivo, categoría..."
          className="pl-9"
        />
      </div>

      <Tabs defaultValue="guias" className="space-y-4">
        <TabsList className="grid grid-cols-2 sm:grid-cols-4 w-full sm:w-auto">
          <TabsTrigger value="guias" className="gap-2">
            <BookOpen className="h-4 w-4" /> Guías
          </TabsTrigger>
          <TabsTrigger value="materiales" className="gap-2">
            <GraduationCap className="h-4 w-4" /> Materiales
          </TabsTrigger>
          <TabsTrigger value="articulos" className="gap-2">
            <FlaskConical className="h-4 w-4" /> Artículos científicos
          </TabsTrigger>
          <TabsTrigger value="redes" className="gap-2">
            <Share2 className="h-4 w-4" /> Redes sociales
          </TabsTrigger>
        </TabsList>

        <TabsContent value="guias">
          <ResourceSection
            category="guias"
            title="Guías"
            description="Documentos guía preparados por el nutricionista."
            canEdit={canEdit}
            canDelete={canDelete}
            accept=".pdf,.doc,.docx,.ppt,.pptx"
            emptyLabel="Aún no hay guías disponibles."
            search={search}
          />
        </TabsContent>

        <TabsContent value="materiales">
          <MaterialsSection canEdit={canEdit} canDelete={canDelete} search={search} />
        </TabsContent>

        <TabsContent value="articulos">
          <ResourceSection
            category="articulos_cientificos"
            title="Artículos científicos"
            description="PDF, imágenes o enlaces (Google Drive) a artículos científicos. Solo el nutricionista puede subir o eliminar; los pacientes pueden descargarlos."
            canEdit={canEdit}
            canDelete={canDelete}
            accept="image/*,.pdf"
            emptyLabel="Aún no hay artículos científicos publicados."
            allowLink
            search={search}
          />
        </TabsContent>

        <TabsContent value="redes">
          <SocialSection canEdit={canEdit} canDelete={canDelete} search={search} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
