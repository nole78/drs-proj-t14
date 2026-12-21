import type { LatLngTuple } from 'leaflet'

// Everything the welcome page says, apart from its components.

export const BRAND_NAME = 'Ribarac'

export const HOME_ROUTES = {
  login: '/login',
  register: '/register',
} as const

/** Ids of the page's sections, used by the navbar links and the scroll spy */
export const HOME_SECTIONS = {
  howItWorks: 'kako-radi',
  locations: 'lokacije',
  topAuthors: 'top-autori',
} as const

export type HomeSectionId = (typeof HOME_SECTIONS)[keyof typeof HOME_SECTIONS]

export type NavLinkItem = {
  id: HomeSectionId
  label: string
}

export const NAV_LINKS: NavLinkItem[] = [
  { id: HOME_SECTIONS.howItWorks, label: 'Kako radi' },
  { id: HOME_SECTIONS.locations, label: 'Lokacije' },
  { id: HOME_SECTIONS.topAuthors, label: 'Top autori' },
]

export type HowItWorksStep = {
  title: string
  text: string
}

export const HOW_IT_WORKS_STEPS: HowItWorksStep[] = [
  {
    title: 'Pronađi vodu na mapi',
    text: 'Reke, jezera, kanali i more, svaka lokacija sa tačnim mestom i vrstom vode.',
  },
  {
    title: 'Pročitaj šta te čeka',
    text: 'Ciljane ribe, sezona i doba dana, težina, oprema, mamci i tehnika koju autor preporučuje.',
  },
  {
    title: 'Oceni i sačuvaj',
    text: 'Posle izlaska na vodu oceni lokaciju i dodaj je u omiljene, da je drugi lakše pronađu.',
  },
  {
    title: 'Postani autor',
    text: 'Iskusni ribolovci dodaju nova mesta sa fotografijom i savetima za ostale.',
  },
]

export type MapSpot = {
  name: string
  water: string
  position: LatLngTuple
}

/** Sample pins for the welcome map, each on a river drawn in serbiaRivers.ts; the real map reads /api/locations */
export const MAP_SPOTS: MapSpot[] = [
  { name: 'Tisa kod Novog Bečeja', water: 'Reka Tisa', position: [45.589, 20.115] },
  { name: 'Dunav kod Novog Sada', water: 'Reka Dunav', position: [45.248, 19.861] },
  { name: 'Specijalni rezervat Zasavica', water: 'Reka Zasavica', position: [44.958, 19.5] },
  { name: 'Sava kod Šapca', water: 'Reka Sava', position: [44.762, 19.696] },
  { name: 'Dunav kod Donjeg Milanovca', water: 'Reka Dunav', position: [44.473, 22.15] },
  { name: 'Drina kod Ljubovije', water: 'Reka Drina', position: [44.197, 19.379] },
  { name: 'Velika Morava kod Ćuprije', water: 'Reka Velika Morava', position: [43.93, 21.35] },
  { name: 'Ovčar-Kablar', water: 'Zapadna Morava', position: [43.904, 20.206] },
  { name: 'Ibar kod Ušća', water: 'Reka Ibar', position: [43.474, 20.604] },
  { name: 'Lim kod Prijepolja', water: 'Reka Lim', position: [43.39, 19.649] },
  { name: 'Nišava kod Bele Palanke', water: 'Reka Nišava', position: [43.234, 22.301] },
  { name: 'Grdelička klisura', water: 'Južna Morava', position: [42.896, 22.063] },
]

export type AuthorTestimonial = {
  id: string
  name: string
  water: string
  photo: string
  quote: string
}

// Seeded sample authors for the welcome page
export const TOP_AUTHORS: AuthorTestimonial[] = [
  {
    id: 'dragan',
    name: 'Dragan Milovanović',
    water: 'Zapadna Morava',
    photo: '/images/home/author-1.webp',
    quote:
      'Godinama sam mesta za soma beležio u svesci. Sada ih imam na mapi, sa sezonom i mamcem, a ribolovci mi javljaju kako je prošlo.',
  },
  {
    id: 'milorad',
    name: 'Milorad Petković',
    water: 'Dunav, Đerdap',
    photo: '/images/home/author-2.webp',
    quote:
      'Na Dunavu svaki kilometar ima svoja pravila. Ovde ih napišem jednom i ne moram svakom posebno da objašnjavam gde da baci.',
  },
  {
    id: 'nikola',
    name: 'Nikola Stanković',
    water: 'Jezero Gruža',
    photo: '/images/home/author-3.webp',
    quote:
      'Ocene su mi najkorisnije. Odmah vidim koja lokacija vredi vožnje, a komentari kažu šta je trenutno aktivno.',
  },
]

export type FooterLink = {
  label: string
  href: string
}

export type FooterColumn = {
  title: string
  links: FooterLink[]
}

export const FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: 'Platforma',
    links: [
      { label: 'Kako radi', href: `#${HOME_SECTIONS.howItWorks}` },
      { label: 'Lokacije', href: `#${HOME_SECTIONS.locations}` },
      { label: 'Top autori', href: `#${HOME_SECTIONS.topAuthors}` },
    ],
  },
  {
    title: 'Nalog',
    links: [
      { label: 'Prijavi se', href: HOME_ROUTES.login },
      { label: 'Pridruži se', href: HOME_ROUTES.register },
    ],
  },
  {
    // These pages are not built yet
    title: 'O nama',
    links: [
      { label: 'O platformi', href: '/o-nama' },
      { label: 'Uslovi korišćenja', href: '/uslovi-koriscenja' },
      { label: 'Politika privatnosti', href: '/privatnost' },
    ],
  },
]
