import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createCatalogItem,
  updateCatalogItem,
  type CatalogItem,
  type CatalogKind,
} from "@/features/catalogs/api";
import { CATALOGS } from "@/features/catalogs/catalogs";
import { catalogKeys } from "@/features/catalogs/queries";
import { errorMessage } from "@/lib/errors";

/** Crear una opción del catálogo (sin `item`) o editarla. El padre lo monta al abrir. */
export function CatalogItemDialog({
  kind,
  item,
  onClose,
}: {
  kind: CatalogKind;
  item?: CatalogItem;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const texts = CATALOGS[kind];
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(item?.description ?? "");

  const save = useMutation({
    mutationFn: async () => {
      const input = { name: name.trim(), description: description.trim() };
      if (item) await updateCatalogItem(kind, item.key, input);
      else await createCatalogItem(kind, input);
    },
    onSuccess: () => {
      toast.success(item ? "Cambios guardados" : `«${name.trim()}» agregado`);
      qc.invalidateQueries({ queryKey: catalogKeys.list(kind) });
      onClose();
    },
    // El nombre repetido llega como violación del índice único: se explica mejor aquí.
    onError: (err) =>
      toast.error(
        errorMessage(err).includes("_name_key")
          ? `Ya existe un ${texts.singular} con ese nombre`
          : errorMessage(err),
      ),
  });

  const valid = !!name.trim();

  return (
    <Dialog open onOpenChange={(open) => !open && !save.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item ? `Editar ${texts.singular}` : `Nuevo ${texts.singular}`}</DialogTitle>
          <DialogDescription>
            {item
              ? "Los pacientes que lo tienen verán el nombre nuevo."
              : "Quedará disponible en la ficha de los pacientes."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) save.mutate();
          }}
        >
          <label className="block space-y-1">
            <span className="text-xs font-medium text-muted-foreground">Nombre</span>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={texts.placeholder}
              maxLength={60}
              autoFocus
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-muted-foreground">
              Descripción (opcional)
            </span>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={300}
              rows={3}
            />
          </label>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose} disabled={save.isPending}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!valid || save.isPending}>
              {save.isPending ? "Guardando…" : item ? "Guardar" : "Agregar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
