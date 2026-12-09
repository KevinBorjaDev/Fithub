import { BookOpen, Camera, ClipboardList, Dumbbell, FileText, Ruler, Salad } from "lucide-react";

export const MODULES = [
  {
    id: "photos",
    title: "Fotos",
    desc: "Sube y compara tu progreso visual.",
    icon: Camera,
    href: "/photos",
  },
  {
    id: "survey",
    title: "Encuesta mensual",
    desc: "Responde tu seguimiento mensual.",
    icon: ClipboardList,
    href: "/survey",
  },
  {
    id: "documents",
    title: "Documentos",
    desc: "Exámenes, bioimpedancia y más.",
    icon: FileText,
    href: "/documents",
  },
  {
    id: "measurements",
    title: "Medidas antropométricas",
    desc: "Peso, perímetros, pliegues y gráficos.",
    icon: Ruler,
    href: "/measurements",
  },
  {
    id: "nutrition",
    title: "Plan nutricional",
    desc: "Tu plan actualizado en PDF.",
    icon: Salad,
    href: "/plan",
  },
  {
    id: "training",
    title: "Plan de entrenamiento",
    desc: "Rutina semanal y cargas.",
    icon: Dumbbell,
    href: "/training",
  },
  {
    id: "program",
    title: "Documentos del programa",
    desc: "Material educativo y guías.",
    icon: BookOpen,
    href: "/program",
  },
] as const;
