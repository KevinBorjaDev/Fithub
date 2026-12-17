import { Dumbbell, Moon, Salad } from "lucide-react";

type AnswerKind = "scale" | "yesno" | "text";
export type Question = { key: string; label: string; kind: AnswerKind; commentOnly?: boolean };
type Section = {
  id: string;
  title: string;
  icon: typeof Salad;
  color: string;
  questions: Question[];
};

export const SECTIONS: Section[] = [
  {
    id: "nutrition",
    title: "Alimentación / Plan nutricional",
    icon: Salad,
    color: "hsl(142 71% 45%)",
    questions: [
      {
        key: "n1",
        label:
          "¿Has podido cumplir con el plan nutricional propuesto o has tenido dificultades para seguirlo? (del 1 al 10)",
        kind: "scale",
      },
      {
        key: "n2",
        label:
          "¿Has logrado respetar los horarios de comida y el número de comidas indicadas al día? (del 1 al 10)",
        kind: "scale",
      },
      {
        key: "n3",
        label: "¿En qué momento del día sientes más hambre?",
        kind: "text",
        commentOnly: true,
      },
      {
        key: "n4",
        label: "¿En qué momento del día sientes menos apetito o falta de hambre?",
        kind: "text",
        commentOnly: true,
      },
      {
        key: "n5",
        label: "¿Cómo describirías actualmente tu relación con la comida?",
        kind: "text",
        commentOnly: true,
      },
      {
        key: "n6",
        label: "¿Has comido entre las comidas planteadas en el plan nutricional?",
        kind: "yesno",
      },
      {
        key: "n7",
        label:
          "¿Has utilizado balanza de alimentos o tazas medidoras para cumplir con las cantidades indicadas?",
        kind: "yesno",
      },
      {
        key: "n8",
        label:
          "¿Hay algún alimento del plan que no te guste o que prefieras no incluir? (Especifica cuál o cuáles)",
        kind: "text",
        commentOnly: true,
      },
      {
        key: "n9",
        label:
          "¿Hay algún alimento que te gustaría incluir en el plan nutricional que actualmente no esté considerado? (Especifica cuál o cuáles)",
        kind: "text",
        commentOnly: true,
      },
      {
        key: "n10",
        label: "Respecto a Comida 1: ¿Has tenido alguna dificultad para cumplirla?",
        kind: "yesno",
      },
      {
        key: "n11",
        label: "Respecto a Comida 2: ¿Has tenido alguna dificultad para cumplirla?",
        kind: "yesno",
      },
      {
        key: "n12",
        label: "Respecto a Comida 3: ¿Has tenido alguna dificultad para cumplirla?",
        kind: "yesno",
      },
      {
        key: "n13",
        label: "Respecto a Comida 4: ¿Has tenido alguna dificultad para cumplirla?",
        kind: "yesno",
      },
      {
        key: "n14",
        label: "Respecto a Comida 5: ¿Has tenido alguna dificultad para cumplirla?",
        kind: "yesno",
      },
      {
        key: "n15",
        label: "¿Estás incluyendo alimentos integrales en tu alimentación?",
        kind: "yesno",
      },
      {
        key: "n16",
        label: "¿Cuánta agua estás consumiendo al día? (Especifica en vasos o litros)",
        kind: "text",
        commentOnly: true,
      },
      {
        key: "n17",
        label: "¿Has presentado molestias estomacales o digestivas? (Si es así, describe cuáles)",
        kind: "yesno",
      },
      {
        key: "n18",
        label:
          "¿Consideras que el plan nutricional se adapta adecuadamente a tu entrenamiento o actividad física?",
        kind: "yesno",
      },
      {
        key: "n19",
        label: "¿Estás consumiendo alimentos fuera de la dieta planteada? (Detalla en comentarios)",
        kind: "yesno",
      },
      {
        key: "n20",
        label:
          "¿Estás consumiendo los suplementos pautados? ¿O algún otro tipo de suplemento? (describe)",
        kind: "yesno",
      },
      {
        key: "n21",
        label:
          "Comentarios finales o información adicional que consideres importante sobre tu alimentación.",
        kind: "text",
        commentOnly: true,
      },
    ],
  },
  {
    id: "training",
    title: "Actividad pauta y entrenamientos",
    icon: Dumbbell,
    color: "hsl(217 91% 60%)",
    questions: [
      {
        key: "t1",
        label: "¿Has cumplido con el entrenamiento programado durante la semana?",
        kind: "yesno",
      },
      {
        key: "t2",
        label: "¿Has notado mejoras en tu rendimiento durante los entrenamientos?",
        kind: "yesno",
      },
      {
        key: "t3",
        label: "¿Has presentado fatiga muscular temprana durante el entrenamiento?",
        kind: "yesno",
      },
      {
        key: "t4",
        label: "¿Has tenido dificultad para recuperarte después de los entrenamientos?",
        kind: "yesno",
      },
      {
        key: "t5",
        label: "¿Qué grupo muscular sientes que te cuesta más recuperar?",
        kind: "text",
        commentOnly: true,
      },
      { key: "t6", label: "¿Te sientes motivado actualmente para entrenar?", kind: "yesno" },
      {
        key: "t7",
        label:
          "¿Has cumplido con los pasos diarios o con la bicicleta/spinning programada durante la semana?",
        kind: "yesno",
      },
      {
        key: "t8",
        label: "¿Cuántos pasos en promedio realizas al día?",
        kind: "text",
        commentOnly: true,
      },
      {
        key: "t9",
        label: "¿Presentas alguna dificultad para realizar el entrenamiento pautado?",
        kind: "yesno",
      },
      {
        key: "t10",
        label: "¿Qué ejercicios te cuesta más realizar durante tu entrenamiento?",
        kind: "text",
        commentOnly: true,
      },
      {
        key: "t11",
        label:
          "Comentarios finales o información adicional sobre tu entrenamiento y actividad física.",
        kind: "text",
        commentOnly: true,
      },
    ],
  },
  {
    id: "sleep",
    title: "Higiene de sueño y hábitos",
    icon: Moon,
    color: "hsl(280 65% 60%)",
    questions: [
      { key: "s1", label: "¿Has presentado dificultad para dormir recientemente?", kind: "yesno" },
      {
        key: "s2",
        label: "¿Cuántas horas has dormido en promedio por noche durante la última semana?",
        kind: "text",
        commentOnly: true,
      },
      {
        key: "s3",
        label: "¿Te cuesta conciliar el sueño al momento de ir a dormir?",
        kind: "yesno",
      },
      { key: "s4", label: "¿Sueles despertarte durante la noche?", kind: "yesno" },
      {
        key: "s5",
        label: "¿Te levantas para ir al baño durante la noche con frecuencia?",
        kind: "yesno",
      },
      {
        key: "s6",
        label: "¿Has presentado problemas de erección? (Solo para hombres)",
        kind: "yesno",
      },
      {
        key: "s7",
        label: "¿Has presentado irregularidades en tu ciclo menstrual? (Solo para mujeres)",
        kind: "yesno",
      },
      {
        key: "s8",
        label:
          "Comentarios finales o información adicional sobre tu descanso, sueño o hábitos diarios.",
        kind: "text",
        commentOnly: true,
      },
    ],
  },
];

export const SURVEY_SECTIONS = SECTIONS;
