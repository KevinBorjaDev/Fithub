import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { BrandLogo } from "@/components/brand-logo";
import { LoadingState, QueryErrorState } from "@/components/query-states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updatePassword } from "@/features/auth/api";
import { useProfile } from "@/features/profiles/queries";
import { PENDING_STATUS } from "@/features/profiles/status";
import { useAuth } from "@/hooks/use-auth";
import { errorMessage } from "@/lib/errors";
import { firstIssue } from "@/lib/validation";

export const Route = createFileRoute("/activate-account")({
  head: () => ({
    meta: [{ title: "Activar cuenta" }, { name: "robots", content: "noindex" }],
  }),
  component: ActivateAccountPage,
});

const passwordsSchema = z
  .object({
    password: z.string().min(8, "Mínimo 8 caracteres").max(72, "Máximo 72 caracteres"),
    confirmation: z.string(),
  })
  .refine((p) => p.password === p.confirmation, { message: "Las contraseñas no coinciden" });

/** Primer ingreso de una cuenta creada por el admin: cambiar la contraseña provisional. */
function ActivateAccountPage() {
  const navigate = useNavigate();
  const { session, loading } = useAuth();
  const profileQuery = useProfile(session?.user.id);
  const isPending = profileQuery.data?.status === PENDING_STATUS;
  // Solo para cuentas pendientes: el resto no tiene nada que hacer aquí.
  const redirectTo =
    !loading && !session ? "/auth" : profileQuery.data && !isPending ? "/dashboard" : null;

  useEffect(() => {
    if (redirectTo) navigate({ to: redirectTo, replace: true });
  }, [redirectTo, navigate]);

  return (
    <main
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: "var(--gradient-hero)" }}
    >
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <BrandLogo size="lg" />
        </div>
        <Card style={{ boxShadow: "var(--shadow-elegant)" }}>
          {session && isPending ? (
            <PasswordForm email={session.user.email ?? ""} />
          ) : (
            <CardContent className="pt-6">
              {profileQuery.isError ? (
                <QueryErrorState query={profileQuery} title="No se pudo comprobar tu cuenta" />
              ) : (
                <LoadingState />
              )}
            </CardContent>
          )}
        </Card>
      </div>
    </main>
  );
}

function PasswordForm({ email }: { email: string }) {
  const { signOut } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);

  // Se sale con una carga completa: el perfil y los permisos en memoria son los de antes.
  const leave = async () => {
    setBusy(true);
    await signOut();
    window.location.assign("/auth");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = passwordsSchema.safeParse({ password, confirmation });
    if (!parsed.success) {
      toast.error(firstIssue(parsed.error));
      return;
    }
    setBusy(true);
    try {
      await updatePassword(parsed.data.password);
    } catch (err) {
      toast.error(errorMessage(err));
      setBusy(false);
      return;
    }
    window.location.assign("/dashboard");
  };

  return (
    <>
      <CardHeader>
        <CardTitle>Crea tu contraseña</CardTitle>
        <CardDescription>
          Entraste con una contraseña provisional. Elige la tuya para activar la cuenta{" "}
          <strong>{email}</strong>.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="new-password">Nueva contraseña</Label>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-password">Repite la contraseña</Label>
            <Input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Guardando…" : "Guardar y entrar"}
          </Button>
          <Button type="button" variant="ghost" className="w-full" disabled={busy} onClick={leave}>
            Cerrar sesión
          </Button>
        </form>
      </CardContent>
    </>
  );
}
