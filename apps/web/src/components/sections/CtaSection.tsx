import { ArrowRight } from 'lucide-react'
import { useLang } from '@/i18n'

interface CtaSectionProps {
  onBookingClick?: () => void
}

const CTA = {
  es: {
    title: ['No necesitas un arreglo rápido.', 'Necesitas un plan pensado para ti'],
    text: 'Empezamos con una valoración de tu piel y tus objetivos, y diseñamos juntas el tratamiento que mejor encaja contigo.',
    button: 'Empieza hoy',
  },
  en: {
    title: ["You don't need a quick fix.", 'You need a plan made for you'],
    text: 'We start by assessing your skin and your goals, and together we design the treatment that suits you best.',
    button: 'Get started',
  },
  uk: {
    title: ['Вам не потрібне швидке рішення.', 'Вам потрібен план, створений саме для вас'],
    text: 'Ми починаємо з оцінки вашої шкіри та ваших цілей і разом підбираємо процедуру, яка підходить саме вам.',
    button: 'Почати сьогодні',
  },
}

// Llamada final antes del formulario de reserva, como el cierre de la web de
// referencia: una frase potente y un solo botón. Verde oscuro del bosque del hero.
export const CtaSection = ({ onBookingClick }: CtaSectionProps) => {
  const t = CTA[useLang()]

  return (
    <section className="bg-[#2f3a22] py-24">
      <div className="max-w-3xl mx-auto px-6 text-center space-y-8">
        <h2 className="text-3xl lg:text-5xl font-light text-white leading-tight">
          {t.title[0]}
          <br />
          <span className="font-serif italic text-gold-100">{t.title[1]}</span>
        </h2>
        <p className="text-lg text-white/80 leading-relaxed max-w-xl mx-auto">{t.text}</p>
        <button
          onClick={onBookingClick}
          className="inline-flex items-center gap-2 bg-white text-neutral-900 px-8 py-3.5 rounded-[15px] hover:bg-gold-100 transition-all duration-300 group shadow-md"
        >
          {t.button}
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </section>
  )
}
