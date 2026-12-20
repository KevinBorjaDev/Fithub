import { Link, type LinkProps } from "@tanstack/react-router";
import { ChevronRight, type LucideIcon } from "lucide-react";

import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** Acceso desde el panel de administración a una pantalla dedicada. */
export function AdminModuleCard({
  to,
  icon: Icon,
  title,
  description,
}: {
  to: LinkProps["to"];
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <Link to={to} className="group block">
      <Card
        className="h-full transition-colors group-hover:border-primary/60"
        style={{ boxShadow: "var(--shadow-elegant)" }}
      >
        <CardHeader>
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
              style={{ background: "var(--gradient-primary)" }}
            >
              <Icon className="h-5 w-5 text-primary-foreground" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <CardTitle>{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </div>
            <ChevronRight
              className="h-5 w-5 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
              aria-hidden
            />
          </div>
        </CardHeader>
      </Card>
    </Link>
  );
}
