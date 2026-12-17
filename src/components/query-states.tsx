import { AlertTriangle, Loader2, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { errorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";

/** Indicador de carga de una sección o pantalla. */
export function LoadingState({ label, className }: { label?: string; className?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground",
        className,
      )}
    >
      <Loader2 className="h-6 w-6 animate-spin" aria-hidden />
      {label ? <span>{label}</span> : <span className="sr-only">Cargando…</span>}
    </div>
  );
}

/**
 * Error al cargar datos, con opción de reintentar. Recibe la consulta completa de
 * TanStack Query para no tener que desestructurar `error` y `refetch` en cada pantalla.
 */
export function QueryErrorState({
  query,
  title = "No se pudo cargar la información",
  className,
}: {
  query: { error: unknown; refetch: () => unknown; isRefetching?: boolean };
  title?: string;
  className?: string;
}) {
  return (
    <Card role="alert" className={cn("border-destructive/40", className)}>
      <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-destructive/10">
          <AlertTriangle className="h-5 w-5 text-destructive" aria-hidden />
        </div>
        <div>
          <p className="font-medium text-foreground">{title}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {errorMessage(query.error, "Revisa tu conexión e inténtalo de nuevo.")}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => query.refetch()}
          disabled={query.isRefetching}
        >
          <RotateCw className={cn("h-4 w-4", query.isRefetching && "animate-spin")} aria-hidden />
          Reintentar
        </Button>
      </CardContent>
    </Card>
  );
}
