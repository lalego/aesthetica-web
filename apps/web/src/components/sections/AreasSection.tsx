import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { PATHS, useLang, type Lang } from '@/i18n'
import { findLanding, landingPath } from '@/content/landings'

// Tratamientos de la portada agrupados por áreas, cada una con una foto de
// ambiente y unos pocos tratamientos destacados, como en la web de referencia.
// El catálogo completo con filtros sigue en la página de tratamientos.

type L = Record<Lang, string>

interface Area {
  /** Página de categoría en `landings.ts`. */
  landing: string
  /** Título de la tarjeta si no es el nombre de la página. */
  title?: L
  img: string
  imgAlt: L
  text: L
  /** `landing`: tratamiento con página propia; si no, solo texto. */
  items: { label: L; landing?: string }[]
}

const AREAS: Area[] = [
  {
    landing: 'faciales',
    img: 'facial',
    imgAlt: { es: 'Mujer con los ojos cerrados durante un tratamiento facial', en: 'Woman with closed eyes during a facial treatment', uk: 'Жінка із заплющеними очима під час догляду за обличчям' },
    text: { es: 'Piel luminosa, limpia y firme.', en: 'Radiant, clean and firm skin.', uk: 'Сяйлива, чиста й пружна шкіра.' },
    items: [
      { label: { es: 'Hydroface Plus', en: 'Hydroface Plus', uk: 'Hydroface Plus' }, landing: 'hydroface-plus' },
      { label: { es: 'Hollywood Peeling', en: 'Hollywood Peel', uk: 'Голлівудський пілінг' }, landing: 'hollywood-peeling' },
      { label: { es: 'Fotorejuvenecimiento SHR-OPT', en: 'SHR-OPT photorejuvenation', uk: 'Фотоомолодження SHR-OPT' }, landing: 'fotorejuvenecimiento' },
      { label: { es: 'Radiofrecuencia facial', en: 'Facial radiofrequency', uk: 'RF-ліфтинг обличчя' }, landing: 'radiofrecuencia-facial' },
      { label: { es: 'Láser ND:YAG', en: 'ND:YAG laser', uk: 'Лазер ND:YAG' }, landing: 'laser-nd-yag' },
    ],
  },
  {
    landing: 'depilacion-laser',
    title: { es: 'Depilación láser cuatri-onda', en: 'Four-wavelength laser hair removal', uk: 'Лазерна епіляція на чотири хвилі' },
    img: 'laser',
    imgAlt: { es: 'Piernas suaves sobre un sillón claro', en: 'Smooth legs on a light armchair', uk: 'Гладенькі ноги на світлому кріслі' },
    text: { es: 'Efectiva, sin dolor, en pocas sesiones y permanente.', en: 'Effective, painless, in few sessions and permanent.', uk: 'Ефективно, без болю, за небагато сеансів і зі стійким результатом.' },
    items: [
      { label: { es: 'Para todos los fototipos de piel y todo tipo de vello', en: 'For all skin phototypes and all hair types', uk: 'Для всіх фототипів шкіри та всіх типів волосся' } },
      { label: { es: 'Cuerpo completo mujer y hombre', en: 'Full body, women and men', uk: 'Усе тіло, для жінок і чоловіків' } },
    ],
  },
  {
    landing: 'corporales',
    img: 'corporal',
    imgAlt: { es: 'Piernas en la arena junto a la orilla del mar', en: 'Legs on the sand by the sea', uk: 'Ноги на піску біля моря' },
    text: { es: 'Modela, tonifica y descansa las piernas.', en: 'Shape, tone and relieve tired legs.', uk: 'Моделювання, тонус і легкість у ногах.' },
    items: [
      { label: { es: 'Presoterapia', en: 'Pressotherapy', uk: 'Пресотерапія' }, landing: 'presoterapia' },
      { label: { es: 'Body Sculpture', en: 'Body Sculpture', uk: 'Body Sculpture' } },
      { label: { es: 'Abdomen de Acero', en: 'Abdomen de Acero', uk: 'Abdomen de Acero' } },
    ],
  },
  {
    landing: 'masajes',
    img: 'masajes',
    imgAlt: { es: 'Mujer relajada tumbada en la arena', en: 'Relaxed woman lying on the sand', uk: 'Розслаблена жінка лежить на піску' },
    text: { es: 'Un momento solo para ti.', en: 'A moment just for you.', uk: 'Час лише для вас.' },
    items: [
      { label: { es: 'Masaje completo integral', en: 'Full body massage', uk: 'Повний масаж тіла' } },
      { label: { es: 'Masaje relajante con aromaterapia', en: 'Relaxing aromatherapy massage', uk: 'Розслаблювальний масаж з ароматерапією' } },
      { label: { es: 'Masaje lifting miofascial', en: 'Myofascial lifting massage', uk: 'Міофасціальний ліфтинг-масаж' } },
    ],
  },
  {
    landing: 'salud-mujer-hombre',
    title: { es: 'i-Pelvia FMS para mujeres y hombres', en: 'i-Pelvia FMS for women and men', uk: 'i-Pelvia FMS для жінок і чоловіків' },
    img: 'salud',
    imgAlt: { es: 'Hombre y mujer sonriéndose al aire libre bajo un cielo azul', en: 'Man and woman smiling at each other outdoors under a blue sky', uk: 'Чоловік і жінка усміхаються одне одному на відкритому повітрі під синім небом' },
    text: { es: 'Activa, mejora y remodela de forma integral el conjunto de músculos del suelo pélvico.', en: 'Activates, improves and remodels the pelvic floor muscles as a whole.', uk: 'Активує, покращує та комплексно ремоделює м’язи тазового дна.' },
    items: [
      { label: { es: 'Tonificación y cuidado del suelo pélvico', en: 'Pelvic floor toning and care', uk: 'Тонус і догляд за м’язами тазового дна' } },
      { label: { es: '28 minutos generan alrededor de 12.000 contracciones musculares', en: '28 minutes generate around 12,000 muscle contractions', uk: '28 хвилин — близько 12 000 м’язових скорочень' } },
    ],
  },
  {
    landing: 'novias-y-regalos',
    img: 'novias',
    imgAlt: { es: 'Mujer sonriente al atardecer en la playa', en: 'Smiling woman at sunset on the beach', uk: 'Усміхнена жінка на пляжі під час заходу сонця' },
    text: { es: 'Para tu gran día o para regalar.', en: 'For your big day, or as a gift.', uk: 'Для вашого особливого дня або в подарунок.' },
    items: [
      { label: { es: 'Packs de belleza para novias', en: 'Bridal beauty packages', uk: "Б'юті-пакети для наречених" } },
      { label: { es: 'Rituales para dos', en: 'Rituals for two', uk: 'Ритуали для двох' } },
      { label: { es: 'Tarjeta regalo', en: 'Gift card', uk: 'Подарунковий сертифікат' } },
    ],
  },
]

const COPY = {
  es: {
    title: ['Nuestros', 'tratamientos'],
    intro: 'Elige el área y te preparamos un plan a tu medida.',
    more: 'Ver tratamientos',
    allTitle: '¿Buscas algo concreto?',
    allText: 'Consulta todos los tratamientos con su duración y su precio.',
    all: 'Ver todos',
  },
  en: {
    title: ['Our', 'treatments'],
    intro: 'Choose an area and we will prepare a plan made for you.',
    more: 'See treatments',
    allTitle: 'Looking for something specific?',
    allText: 'Browse every treatment with its duration and price.',
    all: 'See all',
  },
  uk: {
    title: ['Наші', 'процедури'],
    intro: 'Оберіть напрям, і ми складемо план саме для вас.',
    more: 'Дивитися процедури',
    allTitle: 'Шукаєте щось конкретне?',
    allText: 'Перегляньте всі процедури з тривалістю та ціною.',
    all: 'Дивитися всі',
  },
}

const pathOf = (key: string, lang: Lang) => {
  const l = findLanding(key)
  return l ? landingPath(l, lang) : PATHS.treatments[lang]
}

export const AreasSection = () => {
  const lang = useLang()
  const t = COPY[lang]

  return (
    <section id="tratamientos" className="bg-neutral-50 py-20">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-12">
          <h2 className="text-3xl lg:text-4xl font-light text-neutral-800 mb-4">
            {t.title[0]} <span className="font-serif italic text-gold-400">{t.title[1]}</span>
          </h2>
          <p className="text-neutral-600 max-w-xl mx-auto">{t.intro}</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {AREAS.map((area) => {
            const landing = findLanding(area.landing)
            const href = pathOf(area.landing, lang)
            return (
              <article key={area.landing} className="group flex flex-col">
                <Link to={href} className="block aspect-[4/5] rounded-3xl overflow-hidden shadow-sm">
                  <img
                    src={`/img/area-${area.img}-480.webp`}
                    srcSet={`/img/area-${area.img}-480.webp 480w, /img/area-${area.img}-800.webp 800w`}
                    sizes="(min-width: 1024px) 352px, (min-width: 640px) 50vw, 100vw"
                    width={480}
                    height={600}
                    loading="lazy"
                    alt={area.imgAlt[lang]}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </Link>
                <div className="pt-6 space-y-3 flex-1 flex flex-col">
                  <h3 className="text-2xl font-light text-neutral-800">
                    <Link to={href} className="hover:text-gold-500 transition-colors">
                      {area.title?.[lang] ?? landing?.label[lang]}
                    </Link>
                  </h3>
                  <p className="text-neutral-500 italic font-serif">{area.text[lang]}</p>
                  <ul className="space-y-1.5 text-neutral-700 flex-1">
                    {area.items.map(({ label, landing: key }) => (
                      <li key={label.es} className="flex gap-2">
                        <span className="text-gold-300">·</span>
                        {key ? (
                          <Link to={pathOf(key, lang)} className="font-medium hover:text-gold-500 transition-colors">
                            {label[lang]}
                          </Link>
                        ) : (
                          <span>{label[lang]}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                  <Link
                    to={href}
                    className="inline-flex items-center gap-2 pt-2 text-gold-500 hover:text-gold-600 transition-colors"
                  >
                    {t.more}
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </article>
            )
          })}

          {/* Última fila: enlace al catálogo completo, en el verde de la llamada final. */}
          <div className="sm:col-span-2 lg:col-span-3 rounded-3xl bg-[#2f3a22] p-10 flex flex-col justify-center text-center space-y-5 min-h-[14rem]">
            <p className="text-2xl lg:text-3xl font-light text-white font-serif italic">{t.allTitle}</p>
            <p className="text-white/80">{t.allText}</p>
            <div>
              <Link
                to={PATHS.treatments[lang]}
                className="inline-flex items-center gap-2 bg-white text-neutral-900 px-8 py-3.5 rounded-[15px] hover:bg-gold-100 transition-all duration-300 shadow-md"
              >
                {t.all}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
