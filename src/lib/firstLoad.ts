import { supportsWebGL } from '@/hooks/useWebGL'

/*
 * The first load of a visit is covered by a coconut bobbing in the sea (its markup
 * and styles are in index.html, so it shows before any script arrives). Meanwhile
 * everything heavy is fetched, for this page and the others. Then the view flies
 * into the coconut, and the site opens through the hole.
 */

/** Long enough to see the coconut surface, and short enough not to be in the way. */
const MIN_MS = 1700
/** A slow connection stops waiting here. The rest keeps loading behind the site. */
const MAX_MS = 5500
const ZOOM_MS = 1500
/** How far into the zoom the coconut fills the screen and the light comes in. */
const REVEAL = 0.6
/** The hole's radius, as a share of the picture's width. */
const HOLE = 0.055

const IMAGES = [
  ...['vigil', 'clausify', 'waypoint', 'subspot', 'bearcat-buddies'].map(
    (p) => `/projects/${p}.webp`
  ),
  '/palm-poster.webp',
]

let drawn = () => {}
const scene = new Promise<void>((resolve) => (drawn = resolve))
let open = () => {}

/** Tells the loading screen that the page's 3D scene is on the screen. */
export const sceneDrawn = () => drawn()
/** Resolves once the visitor can see the page. */
export const siteOpen = new Promise<void>((resolve) => (open = resolve))

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const fetchImage = (src: string) =>
  new Promise((resolve) => {
    const image = new Image()
    image.onload = image.onerror = resolve
    image.src = src
  })

const fetchAll = () =>
  Promise.allSettled([
    document.fonts.ready,
    import('@/pages/ExperiencePage'),
    import('@/pages/ProjectsPage'),
    import('@/pages/LeadershipPage'),
    import('@/components/home/HomeScene'),
    import('@/components/experience/SpiralScene'),
    import('@/components/projects/WallScene'),
    ...IMAGES.map(fetchImage),
  ])

export async function coverFirstLoad(path: string) {
  const cover = document.getElementById('first-load')
  if (!cover || !document.documentElement.classList.contains('first-load')) return open()

  const has3D = (path === '/' || path === '/experience') && supportsWebGL()
  await Promise.race([
    Promise.all([wait(MIN_MS - performance.now()), fetchAll(), has3D && scene]),
    wait(MAX_MS - performance.now()),
  ])
  await flyIn(cover)
  document.documentElement.classList.remove('first-load')
  cover.remove()
}

/** Grows the coconut until the screen is inside its hole. Only transforms and opacity move. */
async function flyIn(cover: HTMLElement) {
  const nut = cover.querySelector<HTMLElement>('.nut')!
  const inside = cover.querySelector<HTMLElement>('.nut i')!
  const box = nut.getBoundingClientRect()
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
  // Far enough for the hole to pass the furthest corner.
  const corner = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const end = (corner / (box.width * HOLE)) * 1.2

  const now = getComputedStyle(nut).transform
  const from = now === 'none' ? '' : now
  // Each step multiplies the size, which looks like steady flight, and starts gently.
  const steps = Array.from({ length: 41 }, (_, i) => ({
    transform: `${from} scale(${end ** ((i / 40) ** 1.6)})`,
  }))
  const timing = { duration: ZOOM_MS, fill: 'forwards' as const }
  const zoom = nut.animate(steps, timing)
  for (const layer of cover.querySelectorAll('.sea'))
    layer.animate(
      { transform: 'translateY(100%)' },
      { ...timing, duration: ZOOM_MS * 0.5, easing: 'ease-in' }
    )

  await wait(ZOOM_MS * REVEAL)
  // The coconut covers everything by now, so nobody sees the sky go.
  cover.classList.add('open')
  inside.animate({ opacity: 0 }, { duration: 260, fill: 'forwards', easing: 'ease-out' })
  open()
  await zoom.finished
}
