import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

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
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { deleteCatalogItem, type CatalogItem, type CatalogKind } from "@/features/catalogs/api";
import { CATALOGS } from "@/features/catalogs/catalogs";
import { CatalogItemDialog } from "@/features/catalogs/components/catalog-item-dialog";
import { catalogKeys, useCatalog } from "@/features/catalogs/queries";
import { errorMessage } from "@/lib/errors";

/** Mantenedor de un catálogo: agregar, editar y eliminar sus opciones. */
export function CatalogSection({
  kind,
  canEdit,
  canDelete,
}: {
  kind: CatalogKind;
  canEdit: boolean;
  canDelete: boolean;
}) {
  const qc = useQueryClient();
  const texts = CATALOGS[kind];
  const query = useCatalog(kind);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<CatalogItem | null>(null);

  const remove = useMutation({
    mutationFn: (item: CatalogItem) => deleteCatalogItem(kind, item.key),
    onSuccess: (_data, item) => {
      toast.success(`«${item.name}» eliminado`);
      qc.invalidateQueries({ queryKey: catalogKeys.list(kind) });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  if (query.isError) {
    return (
      <QueryErrorState
        query={query}
        title={`No se pudieron cargar los ${texts.title.toLowerCase()}`}
      />
    );
  }
  if (query.isLoading) return <LoadingState />;
  const items = query.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted-foreground">{texts.intro}</p>
        {canEdit && (
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            Agregar {texts.singular}
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="pt-6">
          {items.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Aún no hay {texts.title.toLowerCase()}.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {items.map((item) => (
                <li key={item.key} className="flex items-start gap-3 py-3">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="font-medium">{item.name}</div>
                    {item.description && (
                      <p className="text-sm text-muted-foreground">{item.description}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {canEdit && (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Editar ${item.name}`}
                        onClick={() => setEditing(item)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}
                    {canDelete && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Eliminar ${item.name}`}
                            className="text-muted-foreground hover:text-destructive"
                            disabled={remove.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Eliminar «{item.name}»</AlertDialogTitle>
                            <AlertDialogDescription>
                              Dejará de ofrecerse en la ficha de los pacientes. Si algún paciente lo
                              tiene, no se podrá eliminar hasta cambiárselo.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => remove.mutate(item)}>
                              Eliminar
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {creating && <CatalogItemDialog kind={kind} onClose={() => setCreating(false)} />}
      {editing && <CatalogItemDialog kind={kind} item={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
