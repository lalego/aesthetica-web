import { Check, ScanFace, SlidersHorizontal, Sparkles } from 'lucide-react'
import { useLang } from '@/i18n'

// "Por qué nosotros", como el "Why Rejuvenate?" de la web de referencia: primero
// lo que nota la clienta, después cómo trabajamos y tres pilares.
// Sin lenguaje médico: es un estudio de estética.

const WHY = {
  es: {
    title: ['¿Te', 'suena?'],
    problems: [
      'Tu piel se ve apagada aunque la cuides.',
      'Notas manchas o poros que antes no tenías.',
      'Las piernas cansadas o hinchadas al final del día.',
      'No sabes qué tratamiento es el adecuado para ti.',
    ],
    text: 'Cada piel es distinta. Por eso empezamos con una valoración y te proponemos un plan solo para ti.',
    pillars: [
      { title: 'Valoración', text: 'Miramos tu piel antes de recomendarte nada.' },
      { title: 'Plan a tu medida', text: 'Se adapta a tus resultados sesión a sesión.' },
      { title: 'Resultados naturales', text: 'Que se notan, pero sigues siendo tú.' },
    ],
  },
  en: {
    title: ['Sound', 'familiar?'],
    problems: [
      'Your skin looks dull even though you look after it.',
      "You notice spots or pores you didn't have before.",
      'Your legs feel tired or swollen at the end of the day.',
      "You're not sure which treatment is right for you.",
    ],
    text: 'Every skin is different. That is why we start with an assessment and suggest a plan made just for you.',
    pillars: [
      { title: 'Assessment', text: 'We look at your skin before recommending anything.' },
      { title: 'A plan made for you', text: 'It adapts to your results, session after session.' },
      { title: 'Natural results', text: 'Noticeable, while you still look like you.' },
    ],
  },
  uk: {
    title: ['Вам це', 'знайомо?'],
    problems: [
      'Шкіра виглядає тьмяною, хоча ви про неї дбаєте.',
      "З'явилися пігментні плями або розширені пори.",
      'Наприкінці дня ноги втомлені або набряклі.',
      'Ви не знаєте, яка процедура підходить саме вам.',
    ],
    text: 'Кожна шкіра різна. Тому ми починаємо з оцінки й пропонуємо план, створений саме для вас.',
    pillars: [
      { title: 'Оцінка', text: 'Спершу дивимося на вашу шкіру, а потім радимо.' },
      { title: 'Індивідуальний план', text: 'Він змінюється разом із вашими результатами.' },
      { title: 'Природний результат', text: 'Помітний, але ви залишаєтеся собою.' },
    ],
  },
}

const ICONS = [ScanFace, SlidersHorizontal, Sparkles]

export const WhySection = () => {
  const t = WHY[useLang()]

  return (
    <section className="bg-gold-50 py-20">
      <div className="max-w-6xl mx-auto px-6 grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
        {/* Lo que nota la clienta */}
        <div className="space-y-8">
          <h2 className="text-3xl lg:text-4xl font-light text-neutral-800">
            {t.title[0]} <span className="font-serif italic text-gold-400">{t.title[1]}</span>
          </h2>
          <ul className="space-y-4">
            {t.problems.map((p) => (
              <li key={p} className="flex gap-3 text-lg text-neutral-700">
                <Check className="w-5 h-5 mt-1 flex-shrink-0 text-[#5a7a42]" />
                {p}
              </li>
            ))}
          </ul>
        </div>

        {/* Cómo trabajamos */}
        <div className="space-y-8">
          <p className="text-2xl font-light font-serif italic text-neutral-800 leading-snug">{t.text}</p>
          <div className="space-y-6 border-t border-neutral-200 pt-8">
            {t.pillars.map(({ title, text }, i) => {
              const Icon = ICONS[i]
              return (
                <div key={title} className="flex gap-4">
                  <div className="w-10 h-10 rounded-full bg-gold-100 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-5 h-5 text-gold-400" />
                  </div>
                  <div>
                    <h3 className="font-medium text-neutral-800">{title}</h3>
                    <p className="text-neutral-500">{text}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
