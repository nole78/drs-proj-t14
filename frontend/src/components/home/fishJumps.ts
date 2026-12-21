// The fish that jump out of the footer wordmark, and the random shape of each jump.
// Drawing units are the wordmark's (1200 x 280); every fish points right, centred on 0,0.

export const FishSpecies = {
  CARP: 'saran',
  PIKE: 'stuka',
  CATFISH: 'som',
  ZANDER: 'smudj',
} as const

export type FishSpecies = (typeof FishSpecies)[keyof typeof FishSpecies]

/** A spot on the skin: x, y, radius */
export type FishSpot = readonly [number, number, number]

// Each fish is drawn in layers, back to front: fins, tail (it flaps), body, the darker back,
// markings, then fine lines (gill cover, lateral line, mouth, fin rays) and the eye.
export type FishShape = {
  /** Dorsal, pectoral, pelvic and anal fins */
  fins: string
  /** The tail alone; it flaps from its right edge, where it meets the body */
  tail: string
  body: string
  /** The darker top of the body, laid over it */
  back: string
  /** Fine lines on the body: gill cover, lateral line, mouth, a few scale rows */
  details: string
  /** Rays drawn across the fins */
  rays: string
  /** Spots (the pike) */
  spots?: readonly FishSpot[]
  /** Dark bands across the body (the zander) */
  bars?: string
  /** Barbels, drawn as lines (the carp's short pair, the catfish's long ones) */
  whiskers?: string
  eye: { x: number; y: number; r: number }
  /** Where spray leaves the fish, at the root of the tail */
  tailX: number
}

export const FISH_SHAPES: Record<FishSpecies, FishShape> = {
  // Šaran: deep, humped body, one long dorsal, rounded forked tail, short barbels
  saran: {
    tail: 'M-26-4C-32-6-39-11-45-15C-44-9-42-4-39 0C-42 4-44 9-45 15C-39 11-32 6-26 4Z',
    fins:
      'M-12-16c4-8 14-9 20-6 4 2 6 4 7 6-9-1-19-1-27 0Z' +
      'M16 8c-4 4-8 7-12 8 4-4 7-7 9-9Z' +
      'M-2 15c-2 4-5 6-8 6 2-3 4-5 5-6Z' +
      'M-18 12c-2 4-5 6-8 6 2-3 4-5 5-7Z',
    body: 'M-30 0c2-8 12-15 26-17 14-2 26 3 34 10 4 3 7 6 7 8-1 3-4 6-9 9-10 5-24 7-36 5-12-2-20-8-22-15Z',
    back: 'M-28-4c8-9 22-13 34-13 12 1 21 6 26 12-10-4-26-6-40-4-8 1-15 3-20 5Z',
    details:
      'M24-9c-3 5-3 13 0 18' +
      'M22-1C8-3-10-2-27 0' +
      'M35 2l3 1' +
      'M12-8c2 3 2 5 0 8M4-9c2 3 2 6 0 9M-4-9c2 3 2 6 0 9M-12-8c2 3 2 5 0 8M-20-6c2 2 2 4 0 6',
    rays: 'M-8-17l-2-5M-3-18l-1-6M2-18l0-6M7-18l1-5',
    whiskers: 'M36 3c2 3 1 5-1 6',
    eye: { x: 29, y: -4, r: 2.4 },
    tailX: -34,
  },
  // Štuka: long and low, duck-bill snout, dorsal and anal fins far back, pale spots
  stuka: {
    tail: 'M-36-3C-41-5-47-9-53-13C-52-7-50-3-47 0C-50 3-52 7-53 13C-47 9-41 5-36 3Z',
    fins:
      'M-24-7c2-6 8-8 12-7 0 3-1 5-2 6Z' +
      'M-24 6c2 5 7 7 11 6 0-2-1-4-2-5Z' +
      'M26 4c-3 4-7 6-11 6 3-3 6-5 8-7Z' +
      'M0 8c-2 3-5 4-8 4 2-2 4-4 5-5Z',
    body: 'M-40 0c2-5 14-8 32-9 18-1 34 1 44 4 6 2 12 3 16 4 0 2-4 3-8 4-10 3-24 5-42 5S-32 6-40 0Z',
    back: 'M-38-3c10-4 28-6 46-6.5 16 .5 26 2.5 32 5.5-14-2-32-2-50-1-12 0-22 1-28 2Z',
    details: 'M30-6c-3 4-3 9 0 12M38 1l13-1M28 0C10-1-10-1-36 0',
    rays: 'M-21-9l1-4M-17-10l1-4M-21 8l1 3M-17 9l1 3',
    spots: [
      [-26, -2, 1.3], [-18, -4, 1.1], [-12, 1, 1.4], [-6, -4, 1.2], [0, 2, 1.1], [6, -3, 1.3],
      [12, 1, 1.1], [18, -4, 1], [-20, 3, 1], [-2, -1, 1],
    ],
    eye: { x: 33, y: -4, r: 1.9 },
    tailX: -44,
  },
  // Som: long, broad flat head, tiny dorsal, anal fin along the belly, rounded tail, long barbels
  som: {
    tail: 'M-36-4C-42-7-49-10-53-8C-56-5-56 5-53 8C-49 10-42 7-36 4Z',
    fins:
      'M10-11c2-5 6-6 9-4-1 2-2 3-3 4Z' +
      'M8 8c-14 6-32 5-46-4 12 3 28 4 46 4Z' +
      'M30 6c-3 5-8 7-13 7 4-3 7-6 9-8Z',
    body: 'M-40 0c2-4 12-7 28-9 18-2 34-3 44-1 8 2 12 6 13 10-1 4-5 7-13 8-12 2-28 2-44 0-16-2-26-4-28-8Z',
    back: 'M-38-2c10-4 28-7 46-8.5 14-1 24 .5 30 3.5-12-1-28 0-46 2-14 1-24 2-30 3Z',
    details: 'M28-8c-3 5-3 10 0 15M45 0c-3 2-7 3-11 3M24-1C6-2-14-2-34 0',
    rays: 'M13-12l1-3M16-12l1-3M0 10l-1 2M-10 10l-1 2M-20 9l-1 2',
    whiskers: 'M41-2c7-3 15 1 19 8M41 2c6 1 10 6 11 12M38 5c2 4 2 7 0 10',
    eye: { x: 34, y: -5, r: 1.5 },
    tailX: -44,
  },
  // Smuđ: two dorsal fins (the front one spiny), forked tail, big glassy eye, dark bands
  smudj: {
    tail: 'M-30-4C-35-7-42-12-48-16C-47-9-45-4-41 0C-45 4-47 9-48 16C-42 12-35 7-30 4Z',
    fins:
      'M1-12c3-7 11-10 19-7 1 3 1 5 0 7Z' +
      'M-6-12c-2-6-8-7-14-4 0 3 1 5 2 6Z' +
      'M-14 10c-2 5-7 6-10 4 2-2 4-4 5-5Z' +
      'M6 11c-2 4-5 5-8 5 2-2 4-4 5-5Z' +
      'M22 4c-3 4-7 6-11 6 3-3 6-5 8-7Z',
    body: 'M-34 0c2-6 12-11 28-12 16-1 30 2 39 7 4 2 7 4 8 6-1 2-4 4-9 5-10 4-24 6-40 5-14-1-23-5-26-11Z',
    back: 'M-32-3c8-6 22-9 36-9.5 14 .5 24 3.5 31 8.5-11-3-25-4-41-3-12 1-20 2-26 4Z',
    details: 'M27-7c-3 5-3 10 0 13M24-2C8-4-10-4-30-1M39 2l-4 1',
    rays: 'M4-12l1-7M8-12l1-9M12-12l1-9M16-12l1-8M-9-12l-1-4M-13-12l-1-4M-17-11l-1-3',
    bars: 'M14-10c-.5 4-.5 8 0 11M4-11c-.5 5-.5 9 0 12M-6-11c-.5 5-.5 9 0 12M-16-9c-.5 4-.5 7 0 10',
    eye: { x: 31, y: -3, r: 2.8 },
    tailX: -38,
  },
}

export type Droplet = {
  dx: number
  /** How high it flies, in drawing units */
  height: number
  r: number
  durationS: number
  delayS: number
}

export type FishJump = {
  species: FishSpecies
  /** Where the fish leaves the water */
  x: number
  /** -1 jumps to the left */
  dir: 1 | -1
  distance: number
  height: number
  scale: number
  durationS: number
  tiltFrom: number
  tiltTo: number
  /** Spray thrown up where it leaves the water, and where it lands */
  takeoff: Droplet[]
  landing: Droplet[]
}

const LEFT_EDGE = 90
const RIGHT_EDGE = 1110

const between = (min: number, max: number) => min + Math.random() * (max - min)
const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]

function spray(count: number, startS: number, forward: number): Droplet[] {
  return Array.from({ length: count }, () => ({
    dx: between(-34, 34) + forward,
    height: between(18, 70),
    r: between(1.6, 4.2),
    durationS: between(0.55, 0.95),
    delayS: startS + between(0, 0.12),
  }))
}

export function createFishJump(): FishJump {
  const dir = Math.random() < 0.5 ? 1 : -1
  const distance = between(150, 330)
  const x = dir === 1 ? between(LEFT_EDGE, RIGHT_EDGE - distance) : between(LEFT_EDGE + distance, RIGHT_EDGE)
  const durationS = between(1.3, 2.1)

  return {
    species: pick(Object.values(FishSpecies)),
    x,
    dir,
    distance,
    height: between(95, 190),
    scale: between(1, 1.6),
    durationS,
    tiltFrom: -between(32, 55),
    tiltTo: between(38, 65),
    takeoff: spray(Math.round(between(6, 10)), 0.04, 10),
    landing: spray(Math.round(between(6, 10)), durationS * 0.9, 14),
  }
}

/** How long one jump stays mounted: the flight, then the landing spray settling */
export const fishJumpLifetimeMs = (jump: FishJump) => (jump.durationS + 1.3) * 1000
