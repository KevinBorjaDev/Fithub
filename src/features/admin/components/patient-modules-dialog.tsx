import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { type Profile } from "@/features/profiles/api";
import { Link } from "@tanstack/react-router";
import {
  Camera,
  ClipboardList,
  Dumbbell,
  FileText,
  LayoutDashboard,
  Ruler,
  UtensilsCrossed,
} from "lucide-react";

export function PatientModulesDialog({
  patient,
  onClose,
}: {
  patient: Profile | null;
  onClose: () => void;
}) {
  const modules = patient
    ? ([
        {
          to: "/plan",
          label: "Plan nutricional",
          icon: UtensilsCrossed,
          color: "hsl(140 60% 45%)",
        },
        {
          to: "/training",
          label: "Plan de entrenamiento",
          icon: Dumbbell,
          color: "hsl(210 70% 50%)",
        },
        {
          to: "/measurements",
          label: "Medidas antropométricas",
          icon: Ruler,
          color: "hsl(45 90% 50%)",
        },
        { to: "/photos", label: "Fotos de progreso", icon: Camera, color: "hsl(320 60% 55%)" },
        { to: "/documents", label: "Documentos", icon: FileText, color: "hsl(20 80% 55%)" },
        {
          to: "/admin-surveys",
          label: "Encuestas mensuales",
          icon: ClipboardList,
          color: "hsl(260 60% 55%)",
        },
      ] as const)
    : [];

  return (
    <Dialog open={!!patient} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <LayoutDashboard className="h-5 w-5 text-primary" />
            {patient?.full_name ?? "Paciente"}
          </DialogTitle>
          <DialogDescription>
            Accede directamente a cada módulo de este paciente para visualizar, editar o cargar
            información.
          </DialogDescription>
        </DialogHeader>
        {patient && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {modules.map((m) => (
              <Link
                key={m.to}
                to={m.to}
                search={m.to === "/admin-surveys" ? undefined : ({ patient: patient.id } as never)}
                className="flex items-center gap-3 rounded-lg border border-border/60 p-3 hover:bg-accent/40 transition-colors"
              >
                <div
                  className="h-10 w-10 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: `${m.color}22`, color: m.color }}
                >
                  <m.icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-medium text-sm truncate">{m.label}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    Ver / editar como nutricionista
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
