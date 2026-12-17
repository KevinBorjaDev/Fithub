import { Badge } from "@/components/ui/badge";
import { CATEGORIES } from "@/features/documents/constants";
import { useDocumentCount } from "@/features/documents/queries";

export function CategoryCard({
  category,
  userId,
  onOpen,
}: {
  category: (typeof CATEGORIES)[number];
  userId: string;
  onOpen: () => void;
}) {
  const { data: count } = useDocumentCount(userId, category.key);
  const Icon = category.icon;
  return (
    <button
      onClick={onOpen}
      className="text-left rounded-lg border border-border bg-card p-5 transition-all hover:border-primary/60 hover:-translate-y-0.5"
    >
      <div className="flex items-start gap-4">
        <div className="h-11 w-11 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <div className="text-lg font-semibold text-foreground">{category.title}</div>
          <p className="text-sm text-muted-foreground mt-1">{category.desc}</p>
          <Badge variant="outline" className="mt-3">
            {count ?? 0} documento{count === 1 ? "" : "s"}
          </Badge>
        </div>
      </div>
    </button>
  );
}
