import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

const REMINDERS: Record<number, { emoji: string; title: string; messages: string[] }> = {
  0: {
    emoji: "🌞",
    title: "Domingo de recarga",
    messages: [
      "🌞 Domingo para descansar y prepararte. Organiza tus comidas de la semana 🥗, revisa tu rutina 🏋️ y duerme bien 😴. ¡Mañana volvemos con todo!",
      "🧘 Día de recuperación activa. Estírate, hidrátate 💦 y adelanta tus preparaciones 🍱. Un domingo bien vivido potencia toda tu semana. 💪",
      "📋 Planifica tu semana: entrenamientos 🏃‍♂️, comidas 🍽️ e hidratación 💧. Descansar también es parte del progreso. 🌿",
    ],
  },
  1: {
    emoji: "💪",
    title: "¡Buen inicio de semana!",
    messages: [
      "🚀 Arrancamos la semana con toda la energía. Cumple con tus entrenamientos 🏋️‍♂️ y sigue los pasos de tu plan nutricional 🥗. ¡Tú puedes! 💧",
      "🌟 ¡Lunes de acción! Recuerda hidratarte 💦, respetar tus horarios de comida 🍽️ y darlo todo en tu rutina 🏃‍♂️. La constancia construye resultados.",
      "🔥 Nueva semana, nuevas oportunidades. Activa tu cuerpo 🏋️, cuida tu alimentación 🥦 y mantén tu hidratación 💧. ¡Vamos con todo!",
    ],
  },
  2: {
    emoji: "🏃‍♂️",
    title: "¡Martes de constancia!",
    messages: [
      "🏃‍♂️ Segundo día de la semana, mantén el ritmo. Cumple con tu entrenamiento 🏋️, respeta tus porciones 🥗 y toma agua 💧. ¡Vas muy bien!",
      "🍎 Martes de disciplina. Prioriza proteínas, vegetales y una buena hidratación 💦. Tu cuerpo lo agradecerá. 💪",
      "⚡ La constancia es más fuerte que la motivación. Sigue tu plan al pie de la letra hoy 🥦🏋️. ¡A por el día!",
    ],
  },
  3: {
    emoji: "⚡",
    title: "Recordatorio de mitad de semana",
    messages: [
      "⚡ ¡Vas a mitad de semana! Sigue firme con tus entrenamientos 🏋️‍♀️ y respeta tu plan nutricional 🥗. El esfuerzo constante marca la diferencia. 💪",
      "🎯 Mitad de semana, mitad del camino recorrido. No bajes el ritmo: entrena 🏃‍♂️, aliméntate bien 🍎 y toma tu agua 💧. ¡Muy bien!",
      "🙌 Miércoles de foco. Continúa con tu rutina de ejercicios 🏋️ y cuida cada comida 🍽️ según tu plan. Cada día suma. 🔥",
    ],
  },
  4: {
    emoji: "🔥",
    title: "¡Jueves imparable!",
    messages: [
      "🔥 Jueves de energía. Ya casi terminamos la semana fuerte: entrena con foco 🏋️ y respeta tus comidas 🥗. ¡Sigue así!",
      "💧 Revisa cómo va tu hidratación hoy 💦 y no te saltes tus tiempos de comida 🍽️. Pequeños hábitos, grandes resultados. 💪",
      "🏆 Un día más cerca de tus objetivos. Cumple tu rutina 🏃‍♀️ y aliméntate según tu plan 🥦. ¡Vas por buen camino!",
    ],
  },
  5: {
    emoji: "🥇",
    title: "¡Planifiquemos el fin de semana!",
    messages: [
      "🥇 ¡Viernes! Aprovecha el fin de semana para planificar tus comidas 🍽️, entrenamientos 🏋️ y actividades deportivas ⚽. Un buen plan asegura mejores resultados. 💧",
      "📆 El fin de semana también cuenta. Organiza tus preparaciones 🥗, tus rutinas 🏃‍♂️ y disfruta de actividades deportivas al aire libre 🚴. ¡Sigue firme!",
      "🌿 Viernes de planificación: adelanta tus comidas 🍱, define tus horarios de entrenamiento 💪 y mantén una buena hidratación 💦. Tu constancia es tu superpoder.",
    ],
  },
  6: {
    emoji: "⚽",
    title: "¡Sábado activo!",
    messages: [
      "⚽ Sábado ideal para moverte al aire libre 🚴, disfrutar de una actividad deportiva y mantener tu alimentación consciente 🥗. ¡Disfruta con equilibrio! 💧",
      "🏋️‍♀️ Que el fin de semana no rompa tu progreso. Entrena, hidrátate 💦 y elige opciones saludables 🍎. ¡Tú decides tus resultados!",
      "🥦 Aprovecha el sábado para cocinar rico y saludable 🍱, moverte 🏃‍♂️ y descansar bien 😴. Balance = progreso. 💪",
    ],
  },
};

export function WeeklyReminder() {
  const today = new Date();
  const day = today.getDay();
  const config = REMINDERS[day];
  if (!config) return null;
  const weekIdx = Math.floor(
    (today.getTime() - new Date(today.getFullYear(), 0, 1).getTime()) / (7 * 24 * 3600 * 1000),
  );
  const message = config.messages[weekIdx % config.messages.length];
  return (
    <Card
      className="border-primary/30 overflow-hidden relative"
      style={{ boxShadow: "var(--shadow-elegant)" }}
    >
      <div
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{ background: "var(--gradient-primary)" }}
      />
      <CardContent className="relative p-5 sm:p-6 flex gap-4 items-start">
        <div
          className="h-11 w-11 rounded-lg flex items-center justify-center shrink-0 text-2xl"
          style={{ background: "var(--gradient-primary)", boxShadow: "var(--shadow-glow)" }}
        >
          <span aria-hidden>{config.emoji}</span>
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <div className="font-semibold text-foreground">{config.title}</div>
            <Badge variant="outline" className="text-[10px] uppercase tracking-wider">
              Recordatorio
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{message}</p>
        </div>
      </CardContent>
    </Card>
  );
}
