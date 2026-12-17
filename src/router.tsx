import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { toast } from "sonner";

import { errorMessage } from "@/lib/errors";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient({
    queryCache: new QueryCache({
      // Si la consulta ya tenía datos, la pantalla los sigue mostrando: se avisa con un
      // toast que no se pudieron actualizar. La primera carga fallida la muestra cada
      // pantalla con <QueryErrorState>.
      onError: (error, query) => {
        if (query.state.data !== undefined) {
          toast.error(errorMessage(error, "No se pudo actualizar la información"));
        }
      },
    }),
    mutationCache: new MutationCache({
      // Red de seguridad: una mutación sin `onError` propio no debe fallar en silencio.
      onError: (error, _variables, _context, mutation) => {
        if (!mutation.options.onError) toast.error(errorMessage(error));
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false,
        retry: 1,
      },
      mutations: { retry: 0 },
    },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultViewTransition: true,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
