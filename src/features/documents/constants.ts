import { type DocCategory } from "@/features/documents/api";
import { Activity, ClipboardList, FlaskConical, Stethoscope } from "lucide-react";

export const CATEGORIES: {
  key: DocCategory;
  title: string;
  desc: string;
  icon: typeof FlaskConical;
}[] = [
  {
    key: "examenes_laboratorio",
    title: "Exámenes de laboratorio",
    desc: "Análisis clínicos y de sangre.",
    icon: FlaskConical,
  },
  {
    key: "examen_bioimpedancia",
    title: "Examen de bioimpedancia",
    desc: "Composición corporal.",
    icon: Activity,
  },
  {
    key: "ficha_nutricional",
    title: "Ficha nutricional",
    desc: "Registro alimentario y encuestas.",
    icon: ClipboardList,
  },
  {
    key: "tratamiento_medico_actual",
    title: "Tratamiento médico actual",
    desc: "Medicación y diagnósticos vigentes.",
    icon: Stethoscope,
  },
];

export const ALLOWED_EXT = ["pdf", "doc", "docx", "ppt", "pptx", "xls", "xlsx", "zip"];
export const MAX_MB = 25;
