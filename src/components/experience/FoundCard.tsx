import { FOUND_LINES } from '@/data/foundLines'
import { AirmailEdge, Stamp } from './Postcard'
import { PADDING } from './cardSize'

/** A pen sketch along the bottom: a paper boat and a message in a bottle, off a tiny island. */
function Doodle() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 640 200"
      preserveAspectRatio="xMaxYMax slice"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="absolute inset-x-0 bottom-5 h-[54%] w-full text-ink/45"
    >
      {/* Sun and gulls */}
      <circle cx="372" cy="44" r="17" className="stroke-[#D99A1C]" />
      <path
        className="stroke-[#D99A1C]"
        d="M372 14v-8M372 82v-8M342 44h-8M410 44h-8M351 23l-6-6M393 23l6-6M351 65l-6 6M393 65l6 6"
      />
      <path d="M262 52q8-9 14 0q7-9 15 0M300 30q6-7 11 0q6-7 12 0M206 34q6-7 11 0q6-7 12 0" />
      {/* Island and palm */}
      <path d="M462 160q62-44 136 0" />
      <path d="M534 138q-4-40 12-72M541 138q-2-38 12-70M533 118l8 2M534 100l9 3M539 84l9 3" />
      <path d="M550 66q-24-22-48 2q26-8 48-2q-8-26-36-28q24 8 36 28q8-28 38-24q-28 6-38 24q28-8 44 18q-20-18-44-18q18 10 14 36q-6-24-14-36" />
      {/* Paper boat */}
      <path d="M292 146h84l-16 24h-52zM334 146v-42l-30 42M334 104l30 42" />
      {/* Message in a bottle */}
      <g transform="rotate(-24 178 146)">
        <path d="M150 134h40q8 0 12 6h14v12h-14q-4 6-12 6h-40q-6 0-6-6v-12q0-6 6-6zM216 141h7v10h-7M156 140h26v12h-26zM162 146h14" />
      </g>
      {/* Sea */}
      <path d="M8 172q14-10 28 0t28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0" />
      <path d="M36 190q14-10 28 0t28 0 28 0M216 190q14-10 28 0t28 0 28 0 28 0M420 190q14-10 28 0t28 0 28 0 28 0 28 0" />
    </svg>
  )
}

/** The inside of a found card. It fills whatever height it is given. */
export default function FoundCard({ line }: { line: number }) {
  return (
    <div data-part="content" className="relative h-full" style={{ padding: PADDING }}>
      <Stamp year="????" />
      <p className="max-w-[16ch] pt-[104px] font-display text-[clamp(1.625rem,1.1rem+2vw,2.75rem)] font-medium leading-[1.1] tracking-[-0.02em] sm:pt-2">
        {FOUND_LINES[line]}
      </p>
      <Doodle />
      <AirmailEdge />
    </div>
  )
}
