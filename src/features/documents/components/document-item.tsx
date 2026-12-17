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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  deleteDocument,
  documentDownloadUrl,
  updateDocument,
  type PatientDocument,
} from "@/features/documents/api";
import { formatDateLong } from "@/lib/dates";
import { formatFileSize } from "@/lib/format";

import { Download, FileText, Loader2, Pencil, Save, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type DocRow = PatientDocument;

export function DocumentItem({
  doc,
  canEdit,
  canDelete,
  isOwner,
  onChanged,
}: {
  doc: DocRow;
  canEdit: boolean;
  canDelete: boolean;
  isOwner: boolean;
  onChanged: () => void;
}) {
  const canEditDate = isOwner || canEdit;
  const [editingDate, setEditingDate] = useState(false);
  const [newDate, setNewDate] = useState(doc.document_date);
  const [savingDate, setSavingDate] = useState(false);
  const [patientComment, setPatientComment] = useState(doc.patient_comment ?? "");
  const [nutriComment, setNutriComment] = useState(doc.nutritionist_comment ?? "");
  const [savingPatient, setSavingPatient] = useState(false);
  const [savingNutri, setSavingNutri] = useState(false);

  useEffect(() => {
    setNewDate(doc.document_date);
    setEditingDate(false);
  }, [doc.id, doc.document_date]);

  useEffect(() => {
    setPatientComment(doc.patient_comment ?? "");
    setNutriComment(doc.nutritionist_comment ?? "");
  }, [doc.id, doc.patient_comment, doc.nutritionist_comment]);

  const saveDate = async () => {
    if (!newDate || newDate === doc.document_date) {
      setEditingDate(false);
      return;
    }
    setSavingDate(true);
    try {
      await updateDocument(doc.id, { document_date: newDate });
      toast.success("Fecha actualizada");
      setEditingDate(false);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al actualizar la fecha");
    } finally {
      setSavingDate(false);
    }
  };

  const savePatient = async () => {
    setSavingPatient(true);
    try {
      await updateDocument(doc.id, { patient_comment: patientComment });
      toast.success("Comentario guardado");
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSavingPatient(false);
    }
  };

  const saveNutri = async () => {
    setSavingNutri(true);
    try {
      await updateDocument(doc.id, { nutritionist_comment: nutriComment });
      toast.success("Comentario guardado");
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSavingNutri(false);
    }
  };

  const download = async () => {
    const url = await documentDownloadUrl(doc);
    if (!url) {
      toast.error("No se pudo generar el enlace");
      return;
    }
    window.open(url, "_blank");
  };

  const remove = async () => {
    try {
      await deleteDocument(doc);
      toast.success("Documento eliminado");
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al eliminar");
    }
  };

  return (
    <Card>
      <CardContent className="p-5 space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div className="h-10 w-10 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="font-medium text-foreground truncate">{doc.original_filename}</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                {formatFileSize(doc.size_bytes)}
              </div>
              <div className="mt-2">
                {editingDate ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      aria-label="Nueva fecha"
                      type="date"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-auto h-8"
                      disabled={savingDate}
                    />
                    <Button size="sm" onClick={saveDate} disabled={savingDate}>
                      {savingDate ? (
                        <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                      ) : (
                        <Save className="h-3 w-3 mr-2" />
                      )}
                      Guardar
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setNewDate(doc.document_date);
                        setEditingDate(false);
                      }}
                      disabled={savingDate}
                    >
                      <X className="h-3 w-3 mr-2" /> Cancelar
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{formatDateLong(doc.document_date)}</Badge>
                    {canEditDate && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs"
                        onClick={() => setEditingDate(true)}
                      >
                        <Pencil className="h-3 w-3 mr-1" /> Cambiar fecha
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button size="sm" variant="outline" onClick={download}>
              <Download className="h-3 w-3 mr-2" /> Descargar
            </Button>
            {(isOwner || canDelete) && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    aria-label="Eliminar documento"
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Eliminar documento</AlertDialogTitle>
                    <AlertDialogDescription>
                      El archivo y sus comentarios se eliminarán. Esta acción no se puede deshacer.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={remove}>Eliminar</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Comentario del paciente
            </label>
            <Textarea
              aria-label="Comentario del paciente"
              value={patientComment}
              onChange={(e) => setPatientComment(e.target.value)}
              placeholder={isOwner ? "Escribe aquí…" : "Sin comentario del paciente."}
              disabled={!isOwner || savingPatient}
              rows={3}
            />
            {isOwner && (
              <Button
                size="sm"
                variant="outline"
                onClick={savePatient}
                disabled={savingPatient || patientComment === (doc.patient_comment ?? "")}
              >
                {savingPatient ? (
                  <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                ) : (
                  <Save className="h-3 w-3 mr-2" />
                )}
                Guardar comentario
              </Button>
            )}
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Comentario del nutricionista
            </label>
            <Textarea
              aria-label="Comentario del nutricionista"
              value={nutriComment}
              onChange={(e) => setNutriComment(e.target.value)}
              placeholder={canEdit ? "Escribe aquí…" : "Sin comentario del nutricionista."}
              disabled={!canEdit || savingNutri}
              rows={3}
            />
            {canEdit && (
              <Button
                size="sm"
                variant="outline"
                onClick={saveNutri}
                disabled={savingNutri || nutriComment === (doc.nutritionist_comment ?? "")}
              >
                {savingNutri ? (
                  <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                ) : (
                  <Save className="h-3 w-3 mr-2" />
                )}
                Guardar comentario
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
