import { LoadingState, QueryErrorState } from "@/components/query-states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { uploadDocument } from "@/features/documents/api";
import { DocumentItem } from "@/features/documents/components/document-item";
import { ALLOWED_EXT, CATEGORIES, MAX_MB } from "@/features/documents/constants";
import { documentKeys, useDocuments } from "@/features/documents/queries";
import { todayInLima } from "@/lib/dates";

import { useQueryClient } from "@tanstack/react-query";
import { FileText, Loader2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

export function CategoryDetail({
  category,
  userId,
  canEdit,
  canDelete,
  isOwner,
}: {
  category: (typeof CATEGORIES)[number];
  userId: string;
  canEdit: boolean;
  canDelete: boolean;
  isOwner: boolean;
}) {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const docsQuery = useDocuments(userId, category.key);
  const { data: docs, isLoading } = docsQuery;

  const refresh = () => {
    qc.invalidateQueries({ queryKey: documentKeys.category(userId, category.key) });
  };

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    if (!ALLOWED_EXT.includes(ext)) {
      toast.error(`Formato no permitido. Usa: ${ALLOWED_EXT.join(", ")}.`);
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      toast.error(`El archivo no debe superar los ${MAX_MB} MB.`);
      return;
    }
    setUploading(true);
    try {
      await uploadDocument({
        userId,
        category: category.key,
        file,
        documentDate: todayInLima(),
      });
      toast.success("Documento subido");
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al subir");
    } finally {
      setUploading(false);
    }
  };

  const Icon = category.icon;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-md bg-primary/10 text-primary flex items-center justify-center">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-xl">{category.title}</CardTitle>
                <p className="text-sm text-muted-foreground">{category.desc}</p>
              </div>
            </div>
            {(isOwner || canEdit) && (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  className="hidden"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip"
                  onChange={onUpload}
                />
                <Button
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  style={{ background: "var(--gradient-primary)" }}
                >
                  {uploading ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4 mr-2" />
                  )}
                  Subir documento
                </Button>
              </>
            )}
          </div>
        </CardHeader>
      </Card>

      {docsQuery.isError ? (
        <QueryErrorState query={docsQuery} />
      ) : isLoading ? (
        <LoadingState />
      ) : docs && docs.length > 0 ? (
        <div className="space-y-4">
          {docs.map((d) => (
            <DocumentItem
              key={d.id}
              doc={d}
              canEdit={canEdit}
              canDelete={canDelete}
              isOwner={isOwner}
              onChanged={refresh}
            />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-10 text-center">
            <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <FileText className="h-6 w-6 text-primary" />
            </div>
            <div className="text-lg font-semibold text-foreground">Aún no hay documentos</div>
            <p className="text-sm text-muted-foreground mt-1">
              Sube tu primer documento para esta categoría.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
