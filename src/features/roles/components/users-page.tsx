import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, UserCog } from "lucide-react";
import { useEffect, useMemo } from "react";

import { LoadingState, QueryErrorState } from "@/components/query-states";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePatients } from "@/features/patients/queries";
import { useProfiles } from "@/features/profiles/queries";
import { FeaturesSection } from "@/features/roles/components/features-section";
import { RolesSection } from "@/features/roles/components/roles-section";
import { UsersSection } from "@/features/roles/components/users-section";
import { useFeatures, useRoleAssignments, useRoles } from "@/features/roles/queries";
import { useAuth } from "@/hooks/use-auth";

/** Usuarios del consultorio y sus roles. Solo el rol administrador entra aquí. */
export function UsersPage() {
  const { isAdmin, loading, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !isAdmin) navigate({ to: "/dashboard", replace: true });
  }, [loading, isAdmin, navigate]);

  const featuresQuery = useFeatures({ enabled: isAdmin });
  const rolesQuery = useRoles({ enabled: isAdmin });
  const assignmentsQuery = useRoleAssignments({ enabled: isAdmin });
  const profilesQuery = useProfiles({ enabled: isAdmin });
  const patientsQuery = usePatients({ enabled: isAdmin });
  const queries = [featuresQuery, rolesQuery, assignmentsQuery, profilesQuery, patientsQuery];
  const failedQuery = queries.find((q) => q.isError);

  const memberCount = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of assignmentsQuery.data ?? []) counts.set(a.role, (counts.get(a.role) ?? 0) + 1);
    return counts;
  }, [assignmentsQuery.data]);

  // Equipo = cuentas que no son de pacientes. Así también aparece quien se haya quedado sin rol.
  const team = useMemo(() => {
    const patientIds = new Set(patientsQuery.data?.map((p) => p.id));
    return (profilesQuery.data ?? []).filter((p) => !patientIds.has(p.id));
  }, [profilesQuery.data, patientsQuery.data]);

  if (loading || !isAdmin) return <LoadingState className="min-h-[50vh]" />;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:py-10">
      <Button asChild variant="ghost" size="sm">
        <Link to="/admin">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver al panel
        </Link>
      </Button>

      <Card style={{ boxShadow: "var(--shadow-elegant)" }}>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
              style={{ background: "var(--gradient-primary)" }}
            >
              <UserCog className="h-5 w-5 text-primary-foreground" aria-hidden />
            </div>
            <div>
              <CardTitle>Administrar usuarios</CardTitle>
              <CardDescription>
                Administradores y equipo: su rol, su estado y qué puede hacer cada rol.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
      </Card>

      {failedQuery ? (
        <QueryErrorState query={failedQuery} title="No se pudieron cargar los usuarios" />
      ) : queries.some((q) => q.isLoading) ? (
        <LoadingState />
      ) : (
        <Tabs defaultValue="users">
          <TabsList>
            <TabsTrigger value="users">Usuarios</TabsTrigger>
            <TabsTrigger value="roles">Roles</TabsTrigger>
            <TabsTrigger value="features">Funcionalidades</TabsTrigger>
          </TabsList>
          <TabsContent value="users" className="mt-4">
            <UsersSection
              roles={rolesQuery.data ?? []}
              assignments={assignmentsQuery.data ?? []}
              profiles={team}
              currentUserId={user?.id ?? null}
            />
          </TabsContent>
          <TabsContent value="roles" className="mt-4">
            <RolesSection
              roles={rolesQuery.data ?? []}
              features={featuresQuery.data ?? []}
              memberCount={memberCount}
            />
          </TabsContent>
          <TabsContent value="features" className="mt-4">
            <FeaturesSection features={featuresQuery.data ?? []} roles={rolesQuery.data ?? []} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
