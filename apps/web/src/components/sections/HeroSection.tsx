import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { PATHS, useLang } from '@/i18n'
import { statsFor } from '@/content/pages'

interface HeroSectionProps {
  onBookingClick?: () => void
}

const HERO = {
  es: {
    // El H1 es la etiqueta pequeña: lleva las palabras clave sin cambiar el diseño.
    h1: 'Estudio de Estética Avanzada en Ruzafa, València',
    slogan: ['Realza tu', 'belleza natural', 'con confianza'],
    text: 'Tratamientos personalizados con tecnología de vanguardia y una especialista dedicada a tu bienestar y resultados naturales.',
    book: 'Agendar cita',
    see: 'Ver tratamientos',
    stats: statsFor('es', ['Años de experiencia', 'Clientes satisfechos', 'Tratamientos']),
    imgAlt: 'Mujer relajada con los ojos cerrados en un bosque con luz dorada',
    badge: ['Próxima disponibilidad', 'Esta semana · Ruzafa'],
  },
  en: {
    h1: 'Advanced Aesthetics Studio in Ruzafa, Valencia',
    slogan: ['Enhance your', 'natural beauty', 'with confidence'],
    text: 'Personalised treatments with cutting-edge technology and a specialist devoted to your wellbeing and natural-looking results.',
    book: 'Book now',
    see: 'See treatments',
    stats: statsFor('en', ['Years of experience', 'Happy clients', 'Treatments']),
    imgAlt: 'Relaxed woman with closed eyes in a forest in golden light',
    badge: ['Next availability', 'This week · Ruzafa'],
  },
  uk: {
    h1: 'Студія естетичної косметології в Руссафі, Валенсія',
    slogan: ['Підкресліть свою', 'природну красу', 'з упевненістю'],
    text: 'Індивідуальні процедури з передовими технологіями та фахівчиня, яка дбає про ваше самопочуття й природний результат.',
    book: 'Записатися',
    see: 'Усі процедури',
    stats: statsFor('uk', ['Років досвіду', 'Задоволених клієнтів', 'Процедур']),
    imgAlt: 'Розслаблена жінка із заплющеними очима в лісі в золотистому світлі',
    badge: ['Найближчий вільний час', 'Цього тижня · Руссафа'],
  },
}

export const HeroSection = ({ onBookingClick }: HeroSectionProps) => {
  const lang = useLang()
  const t = HERO[lang]

  return (
    <section className="relative min-h-screen flex items-start lg:items-center overflow-hidden bg-[#3b3a1c]">
      {/* Chica tumbada en el bosque: la cara a la derecha (abajo en móvil) y el
          bosque desenfocado donde va el texto. La panorámica es muy ancha para
          que en pantallas normales solo se recorte bosque por la izquierda.
          Es el LCP: prioridad y sin lazy. */}
      <picture>
        <source
          media="(min-width: 1024px)"
          srcSet="/img/hero-cara-1600.webp 1600w, /img/hero-cara-2560.webp 2560w"
          sizes="100vw"
        />
        <img
          src="/img/hero-cara-m-900.webp"
          width={900}
          height={1600}
          alt={t.imgAlt}
          {...{ fetchpriority: 'high' }}
          className="absolute inset-0 w-full h-full object-cover object-bottom lg:object-right"
        />
      </picture>

      {/* Velo para el texto blanco: arriba en móvil, a la izquierda en escritorio. */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#1e2414]/80 via-[#1e2414]/40 to-transparent lg:bg-gradient-to-r lg:from-[#1e2414]/80 lg:via-[#1e2414]/35 lg:to-transparent pointer-events-none" />

      <div className="relative w-full max-w-6xl mx-auto px-6 pt-40 pb-16 lg:pt-40 lg:pb-24">
        <div className="max-w-xl space-y-8">
          <div className="flex justify-center lg:justify-start">
            <h1 className="inline-block text-white font-medium tracking-widest text-xs uppercase border border-white/40 bg-white/10 backdrop-blur-sm px-4 py-1.5 rounded-[15px]">
              {t.h1}
            </h1>
          </div>

          <p className="text-4xl lg:text-6xl font-light text-white leading-tight drop-shadow-sm">
            {t.slogan[0]}{' '}
            <span className="font-serif italic text-gold-100">{t.slogan[1]}</span>
            <br />{t.slogan[2]}
          </p>

          <p className="text-lg text-white/85 leading-relaxed max-w-md">{t.text}</p>

          <div className="flex flex-wrap gap-4 pt-2">
            <button
              onClick={onBookingClick}
              className="bg-white text-neutral-900 px-8 py-3.5 rounded-[15px] hover:bg-gold-100 transition-all duration-300 flex items-center gap-2 group shadow-md"
            >
              {t.book}
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
            <Link
              to={PATHS.treatments[lang]}
              className="border border-white/60 text-white px-8 py-3.5 rounded-[15px] hover:bg-white/10 transition-colors"
            >
              {t.see}
            </Link>
          </div>

          {/* Sellos de confianza */}
          <div className="flex items-center gap-6 pt-4 border-t border-white/25">
            {t.stats.map(({ value, label }, i) => (
              <div key={label} className="contents">
                {i > 0 && <div className="w-px h-8 bg-white/25" />}
                <div className="text-center">
                  <p className="text-2xl font-light text-white">{value}</p>
                  <p className="text-xs text-white/70 mt-0.5">{label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Disponibilidad, abajo a la derecha en escritorio */}
      <div className="hidden lg:block absolute bottom-10 right-10 bg-white/15 backdrop-blur-md px-6 py-4 rounded-2xl border border-white/30 text-white">
        <p className="text-xs text-white/75 mb-0.5">{t.badge[0]}</p>
        <p className="text-sm font-medium">{t.badge[1]}</p>
      </div>
    </section>
  )
}
