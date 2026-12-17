import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { updateProfile } from "@/features/profiles/api";
import { profileKeys } from "@/features/profiles/queries";
import { errorMessage } from "@/lib/errors";

/** Guarda el cambio de estado de un usuario y refresca los perfiles. */
export function useChangeUserStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => updateProfile(id, { status }),
    onSuccess: () => {
      toast.success("Estado actualizado");
      qc.invalidateQueries({ queryKey: profileKeys.all });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}
