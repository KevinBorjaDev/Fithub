import { useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { LOADING_LOGO_URL } from "@/lib/assets";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

const LABEL = "Cargando tu plataforma…";

function useSmoothOverlay(active: boolean) {
  const [rendered, setRendered] = useState(active);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let timer: number | undefined;

    if (active) {
      setLeaving(false);
      timer = window.setTimeout(() => setRendered(true), rendered ? 0 : 120);
      return () => window.clearTimeout(timer);
    }

    if (rendered) {
      setLeaving(true);
      timer = window.setTimeout(() => {
        setRendered(false);
        setLeaving(false);
      }, 360);
      return () => window.clearTimeout(timer);
    }

    return undefined;
  }, [active, rendered]);

  return { rendered, leaving };
}

/**
 * Pantalla de carga del arranque: al abrir la app y al iniciar sesión, mientras se resuelven el
 * usuario y sus permisos. Los guardados y los cambios de página no la muestran: cada pantalla
 * indica su propio progreso.
 */
export function AppLoadingOverlay() {
  const { loading } = useAuth();
  const routerBusy = useRouterState({
    select: (state) => state.status === "pending" || state.isLoading || state.isTransitioning,
  });
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (!loading && !routerBusy) setStarted(true);
  }, [loading, routerBusy]);

  const { rendered, leaving } = useSmoothOverlay(loading || (!started && routerBusy));

  if (!rendered) return null;

  return (
    <div
      className={cn(
        "fixed inset-0 z-[200] grid place-items-center overflow-hidden px-6 transition-opacity duration-300",
        leaving ? "opacity-0" : "opacity-100",
      )}
      role="status"
      aria-live="polite"
      aria-label={LABEL}
    >
      <div className="absolute inset-0 bg-background/75 backdrop-blur-xl" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,color-mix(in_oklab,var(--primary)_16%,transparent),transparent_48%)]" />

      <div className="relative flex flex-col items-center gap-5 text-center">
        <div className="app-loading-logo-shell">
          <img
            src={LOADING_LOGO_URL}
            alt="Diego Rivera Nutricionista"
            className="app-loading-logo h-full w-full object-cover"
            decoding="async"
            loading="eager"
          />
        </div>

        <div className="h-1.5 w-48 overflow-hidden rounded-full bg-secondary/80 shadow-inner">
          <div className="app-loading-bar h-full w-2/5 rounded-full" />
        </div>

        <p className="text-sm font-medium text-foreground/90">{LABEL}</p>
      </div>
    </div>
  );
}
