/**
 * Every photo with smaller copies: its full width in px, then the width it is drawn at on phones
 * and on larger screens, in % of the screen. Photos that slide in their frame are drawn wider
 * than the frame. Make a copy with `cwebp -q 80 -resize 640 0 name.webp -o name-640.webp`.
 */
export const PHOTOS: Record<string, [full: number, phone: number, large: number]> = {
  'ubsa-classroom': [1000, 50, 24],
  kymani: [900, 36, 19],
  'caribbean-board': [1080, 79, 36],
  'ra-staff': [900, 47, 22],
  akwaaba: [1080, 92, 49],
  verge: [1280, 120, 52],
  'colorstack-jpmorgan': [1500, 92, 50],
  'colorstack-steps': [1000, 40, 30],
  'colorstack-board': [1600, 53, 50],
  'ubsa-akwaaba-2026': [1500, 92, 50],
  'ubsa-night': [1500, 92, 50],
}

/** On the first screen, in the order they pop in. */
export const OPENING = ['ubsa-classroom', 'kymani', 'caribbean-board', 'ra-staff']

/** Copies close to the full width would save next to nothing. */
export const copies = (full: number) => [640, 960].filter((width) => width * 1.25 < full)

/** The `<img>` attributes that let the browser pick the smallest copy that still looks sharp. */
export function photo(name: string) {
  const src = `/leadership/${name}.webp`
  if (!PHOTOS[name]) return { src }
  const [full, phone, large] = PHOTOS[name]
  const small = copies(full).map((width) => `/leadership/${name}-${width}.webp ${width}w`)
  return {
    // Before src, or Safari fetches the full photo too.
    sizes: `(max-width: 767px) ${phone}vw, ${large}vw`,
    srcSet: [...small, `${src} ${full}w`].join(', '),
    src,
  }
}

/** Starts on the first screen's photos while the previous page is still leaving. */
export function fetchOpening() {
  for (const name of OPENING) {
    const { src, sizes = '', srcSet = '' } = photo(name)
    Object.assign(new Image(), { sizes, srcset: srcSet, src })
  }
}
