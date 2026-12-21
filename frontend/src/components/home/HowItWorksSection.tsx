import { useSession } from '../../hooks/useSession'
import { ButtonLink } from '../ui/ButtonLink'
import { Icon } from '../ui/Icon'
import { FishingFloat, FishingHook, FishingLine } from './FishingTackle'
import { HOME_ROUTES, HOME_SECTIONS, type HowItWorksStep, type MapSpot } from './homeContent'
import { SerbiaMap } from './SerbiaMap'

export type HowItWorksSectionProps = {
  steps: HowItWorksStep[]
  spots: MapSpot[]
}

export function HowItWorksSection({ steps, spots }: HowItWorksSectionProps) {
  const { isAuthenticated } = useSession()
  return (
    <section
      id={HOME_SECTIONS.howItWorks}
      aria-labelledby="kako-radi-title"
      className="relative isolate scroll-mt-16 overflow-hidden bg-brand-600 py-20 text-white sm:py-20"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <div id={HOME_SECTIONS.locations} className="order-2 scroll-mt-20 lg:order-1">
          <SerbiaMap spots={spots} className="mx-auto aspect-[687/1000] w-full max-w-[22rem] sm:max-w-[25rem]" />
        </div>

        <div className="order-1 lg:order-2">
          <h2 id="kako-radi-title" className="text-balance text-4xl leading-[1.08] font-extrabold tracking-[-0.03em] sm:text-5xl">
            Od tačke na mapi do ribe na udici
          </h2>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-brand-50">
            Svaku lokaciju piše ribolovac koji na njoj peca. Ti biraš vodu, čitaš savete i ostavljaš ocenu za sledećeg.
          </p>

          {/* The steps hang off a fishing line: a float marks each one, a hook ends it */}
          <ol className="relative mt-9 pl-12">
            {steps.map((step) => (
              <li key={step.title} className="group relative pb-5">
                <FishingFloat className="absolute top-0 -left-[44px] h-9 w-5 transition-transform duration-300 ease-out-soft motion-safe:group-hover:translate-y-1" />
                {/* Line from under this float to the next float's stem, or to the hook */}
                <FishingLine className="absolute top-9 -left-[41px] h-[calc(100%-2.25rem)] w-3.5" />
                <h3 className="text-lg font-bold">{step.title}</h3>
                <p className="mt-1 max-w-lg leading-relaxed text-brand-50">{step.text}</p>
              </li>
            ))}
            <li aria-hidden className="relative h-6">
              <FishingHook className="absolute top-0 -left-[45px] h-8 w-5" />
            </li>
          </ol>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {/* Signed in, joining is done: the live map is the one way on */}
            {isAuthenticated ? (
              <ButtonLink to="/locations" variant="light" size="lg">
                <Icon name="map" size={20} />
                Otvori mapu uživo
              </ButtonLink>
            ) : (
              <>
                <ButtonLink to={HOME_ROUTES.register} variant="light" size="lg">
                  Pridruži se ribolovcima
                </ButtonLink>
                <ButtonLink to="/locations" variant="outlineLight" size="lg">
                  <Icon name="map" size={20} />
                  Otvori mapu uživo
                </ButtonLink>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
