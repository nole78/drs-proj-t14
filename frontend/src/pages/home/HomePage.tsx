import { HomeFooter } from '../../components/home/HomeFooter'
import { HomeHero } from '../../components/home/HomeHero'
import { HomeNavbar } from '../../components/home/HomeNavbar'
import { FOOTER_COLUMNS, HOW_IT_WORKS_STEPS, MAP_SPOTS, TOP_AUTHORS } from '../../components/home/homeContent'
import { ScrollFish } from '../../components/home/ScrollFish'
import { HowItWorksSection } from '../../components/home/HowItWorksSection'
import { TopAuthorsSection } from '../../components/home/TopAuthorsSection'

// The welcome page: what Ribarac is, then the way to sign in or join.
// It has its own navbar and full-width sections, so it sits outside AppLayout (see router.tsx).
export function HomePage() {
  return (
    <div className="min-h-svh bg-paper font-brand text-ink antialiased">
      <title>Ribarac · ribolovne lokacije Srbije</title>
      <meta
        name="description"
        content="Ribarac je mapa ribolovnih lokacija Srbije: ciljane ribe, sezona, oprema i ocene ribolovaca za svaku vodu."
      />
      <HomeNavbar />
      <ScrollFish />
      <main>
        <HomeHero />
        <HowItWorksSection steps={HOW_IT_WORKS_STEPS} spots={MAP_SPOTS} />
        <TopAuthorsSection authors={TOP_AUTHORS} />
      </main>
      <HomeFooter columns={FOOTER_COLUMNS} />
    </div>
  )
}
