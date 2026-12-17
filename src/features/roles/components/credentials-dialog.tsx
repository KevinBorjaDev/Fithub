import { Copy } from "lucide-react";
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

export type Credentials = { email: string; password: string };

/** Muestra una sola vez la contraseña provisional, para que el admin se la entregue a la persona. */
export function CredentialsDialog({
  credentials: { email, password },
  onClose,
}: {
  credentials: Credentials;
  onClose: () => void;
}) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password);
      toast.success("Contraseña copiada");
    } catch {
      toast.error("No se pudo copiar: selecciónala y cópiala a mano");
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      {/* Un clic fuera no la cierra: la contraseña no se puede volver a ver. */}
      <DialogContent onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Datos de acceso</DialogTitle>
          <DialogDescription>
            Entrégaselos a la persona. La contraseña no se volverá a mostrar; si se pierde, puedes
            generar otra desde la lista.
          </DialogDescription>
        </DialogHeader>
        <dl className="space-y-3 rounded-md border border-border bg-muted/30 p-4 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Correo</dt>
            <dd className="select-all break-all">{email}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Contraseña provisional</dt>
            <dd className="select-all font-mono text-base">{password}</dd>
          </div>
        </dl>
        <DialogFooter>
          <Button variant="outline" onClick={copy}>
            <Copy className="h-4 w-4" aria-hidden />
            Copiar contraseña
          </Button>
          <Button onClick={onClose}>Listo</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
