import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Feature, Role } from "@/features/roles/api";
import { RolePermissionsEditor } from "@/features/roles/components/role-permissions-editor";

/** Accesos de un rol personalizado a cada funcionalidad. El padre la monta al abrir. */
export function RolePermissionsDialog({
  role,
  features,
  onClose,
}: {
  role: Role;
  features: Feature[];
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      {/* Un clic fuera no la cierra: se perderían los cambios sin guardar. */}
      <DialogContent
        className="max-h-[90vh] max-w-2xl overflow-y-auto"
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Accesos de «{role.name}»</DialogTitle>
          <DialogDescription>
            Marca qué puede hacer este rol en cada funcionalidad. Se aplica a quienes lo tienen la
            próxima vez que entren.
          </DialogDescription>
        </DialogHeader>
        <RolePermissionsEditor role={role} features={features} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
}
