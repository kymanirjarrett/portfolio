import { useRef, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Lines, Org, Photo, Story, Wave } from '@/components/leadership/parts'
import { useParallax } from '@/components/leadership/useParallax'
import { cn } from '@/lib/utils'

/** The water gets deeper on the way down, then the page comes ashore again. */
const SHALLOW = '#cfe9ec'
const SEA = '#8fd0e2'
const DEEP = '#0d4450'
const SAND = '#f6f1e7'

const SECTION = 'relative px-gutter py-[clamp(6rem,14vw,13rem)] lg:pl-[14.5rem]'
const HEADING = 'font-display font-bold tracking-[-0.03em]'
const LARGE = 'text-[clamp(2.4rem,1.2rem+4.6vw,6.2rem)] leading-[0.98]'
const COLUMNS = 'grid grid-cols-12 items-start gap-[var(--grid-gap)]'

const RESIDENTS = 30

const STATEMENT =
  'I get students into classrooms, into rooms where people are hiring, and into places that feel like home.'

/** Where each flyer lands from the middle of the pile (in % of the screen), and its tilt. */
const FLYERS = [
  { src: 'flyer-flags', alt: 'Flag Scavenger Hunt flyer', x: -8, y: -22, turn: -8 },
  { src: 'flyer-plantain', alt: 'Plantain Wars flyer', x: 8, y: -17, turn: 6 },
  { src: 'flyer-sandwich', alt: 'Sandwich making volunteer flyer', x: -9, y: 13, turn: 5 },
  {
    src: 'flyer-relief',
    alt: 'Rhythm for Relief flyer, supporting Hurricane Melissa relief',
    x: 8,
    y: 20,
    turn: -6,
  },
  {
    src: 'caribbean-board',
    alt: 'The 2025 to 2026 Caribbean Coalition board together at a market bar',
    x: 0,
    y: -1,
    turn: -3,
  },
]

const CREDITS = [
  { name: 'ColorStack @ UC', href: 'https://www.instagram.com/colorstackuc/' },
  { name: 'United Black Student Association', href: 'https://www.instagram.com/ubsa__cincy/' },
  { name: 'Caribbean Coalition', href: 'https://www.instagram.com/uccaribbeancoalition/' },
  { name: 'Bearcat Buddies', href: 'https://www.uc.edu/campus-life/cce/bearcat-buddies.html' },
  { name: 'UC Housing', href: 'https://www.uc.edu/campus-life/housing.html' },
]

/** One line of the giant sentence. `from` is where it slides in from, in screen widths. */
function Row({
  from,
  text,
  photo,
  after,
}: {
  from: number
  text?: string
  photo?: string
  after?: string
}) {
  return (
    <span data-row={from} className="mb-[0.1em] flex items-center gap-[0.18em] whitespace-nowrap">
      {text}
      {photo && (
        <span
          data-pill
          className="block h-[0.8em] w-[1.4em] flex-none overflow-hidden rounded-full md:w-[1.75em]"
        >
          <img
            src={`/leadership/${photo}.webp`}
            alt=""
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
        </span>
      )}
      {after}
    </span>
  )
}

export default function LeadershipPage() {
  const ref = useRef<HTMLElement>(null)
  useParallax(ref)

  return (
    <main
      ref={ref}
      id="main-content"
      className="enter-ripple relative isolate overflow-x-clip bg-canvas"
    >
      <section
        data-opening
        className={cn(SECTION, 'min-h-[178svh] pt-32 md:min-h-[165svh] lg:pt-40')}
      >
        <div
          aria-hidden="true"
          className="sea-beside enter-fade absolute inset-0 -z-10 [mask-image:linear-gradient(#000_60%,transparent)]"
        />
        <Link to="/" className="link-inline relative z-10 font-display">
          Back to home
        </Link>
        <h1 className="relative z-[3] mt-6 font-display text-[clamp(3.2rem,1.2rem+9vw,11rem)] font-bold leading-[0.88] tracking-[-0.03em]">
          <Lines lines={['Outside', 'of code']} />
        </h1>
        <Photo
          src="ubsa-board"
          alt="The United Black Student Association board in suits, seated in a classroom"
          className="absolute right-[-4vw] top-[33svh] z-[2] aspect-[3/2] w-[62vw] md:right-[6vw] md:top-[13svh] md:w-[34vw]"
          speed={-0.1}
          lean={16}
          eager
        />
        <Photo
          src="kymani"
          alt="Kymani Jarrett in a black suit, straightening his tie"
          className="absolute left-[5vw] top-[56svh] z-[1] aspect-[4/5] w-[42vw] md:left-[max(13rem,17vw)] md:top-[46svh] md:w-[21vw]"
          speed={-0.22}
          lean={30}
          eager
        />
        <Photo
          src="caribbean-board"
          alt="The Caribbean Coalition board laughing together at a market bar"
          className="absolute right-[6vw] top-[80svh] z-[4] aspect-[5/4] w-[52vw] md:right-[25vw] md:top-[64svh] md:w-[23vw]"
          speed={-0.38}
          lean={52}
          eager
        />
        <Photo
          src="move-in"
          alt="A residence hall staff member laughing on move-in day"
          className="absolute left-[4vw] top-[92svh] z-[2] aspect-[3/4] w-[36vw] md:left-auto md:right-[4vw] md:top-[74svh] md:w-[18vw]"
          speed={-0.16}
          lean={22}
        />
        <Photo
          src="akwaaba"
          alt="Hundreds of students packed into the hall at Akwaaba"
          className="absolute right-[4vw] top-[150svh] z-[3] aspect-video w-[70vw] md:right-[12vw] md:top-[122svh] md:w-[26vw]"
          speed={-0.3}
          lean={38}
        />
        <p
          data-words
          className="relative z-[3] mt-[84svh] font-display text-[clamp(1.5rem,1rem+2.1vw,3.1rem)] font-semibold leading-[1.14] tracking-[-0.02em] md:mt-[64svh] md:max-w-[21ch]"
        >
          {STATEMENT.split(' ').map((word, i) => (
            <span key={i}>{word} </span>
          ))}
        </p>
      </section>

      <section className={cn(SECTION, 'pt-16')}>
        <Photo
          src="bearcat-buddies-van"
          alt="The Bearcat Buddies van parked outside a brick hall"
          className="relative aspect-[4/3] w-full md:aspect-[2.05]"
        />
        <h2 className={cn(HEADING, LARGE, 'mb-6 mt-[clamp(1.8rem,4vw,4rem)]')}>
          <Lines lines={['More tutors in', 'Cincinnati classrooms']} />
        </h2>
        <Org name="Bearcat Buddies" role="Ambassador, Lead Tutor, Secretary" />
        <ul className="mt-[clamp(3rem,6vw,6rem)] grid gap-[var(--grid-gap)] max-md:gap-y-10 md:grid-cols-3">
          <li data-speed={-0.03}>
            <Story title="First I brought people in.">
              As an ambassador I spoke for the program around campus, then recruited and trained the
              UC students who tutor in Cincinnati Public Schools.
            </Story>
          </li>
          <li data-speed={-0.07} className="md:mt-[3vw]">
            <Story title="Then I looked after them.">
              As a lead tutor I bring a new teaching strategy every week, check in after every
              session, and follow up with anyone who missed one.
            </Story>
          </li>
          <li data-speed={-0.11} className="md:mt-[6vw]">
            <Story title="Then I fixed the paperwork.">
              As secretary I replaced pen-and-paper sign-ups with a QR code. Every recruit now
              counts for the ambassador who found them.{' '}
              <Link to="/projects/bearcat-buddies" className="link-inline">
                See how it works
              </Link>
            </Story>
          </li>
        </ul>
        <Wave fill={SHALLOW} />
      </section>

      <section className={SECTION} style={{ backgroundColor: SHALLOW }}>
        <div className={COLUMNS}>
          <div className="relative z-[2] col-span-12 md:col-span-6">
            <Org name="Resident Education & Development" role="Resident Assistant" />
            <h2 className={cn(HEADING, LARGE)}>
              <Lines lines={[`A floor of ${RESIDENTS}`, 'who know', 'each other']} />
            </h2>
            <div
              data-windows
              role="img"
              aria-label={`${RESIDENTS} lit windows, one for each resident`}
              className="mb-4 mt-10 grid w-[86%] max-w-md grid-cols-10 gap-[clamp(5px,0.7vw,11px)]"
            >
              {Array.from({ length: RESIDENTS }, (_, i) => (
                <i key={i} className="lit-window" />
              ))}
            </div>
            <p className="max-w-[44ch] md:max-w-[min(44ch,86%)]">
              One light for each resident. I plan several get-togethers a month, so the people
              behind the doors become neighbors.
            </p>
          </div>
          <div className="relative col-span-12 max-md:mt-8 md:col-span-6 md:mt-[4vw]">
            <Photo
              src="lawn"
              alt="Students sitting together on the grass"
              className="relative aspect-[3/2]"
              speed={-0.05}
            />
            <Photo
              src="welcome-door"
              alt="A residence hall door painted with a welcome message"
              className="relative z-[2] -mt-[16%] ml-[4%] aspect-[5/4] w-[56%] md:-ml-[9%]"
              speed={-0.2}
            />
          </div>
        </div>
        <Wave fill={SEA} />
      </section>

      <section className={SECTION} style={{ backgroundColor: SEA }}>
        <div className={COLUMNS}>
          <div className="relative z-[3] col-span-12 max-md:mb-6 md:order-2 md:col-span-5">
            <Org name="ColorStack @ UC" role="Corporate Outreach Chair" />
            <h2 className={cn(HEADING, 'text-[clamp(2.2rem,1.2rem+3.3vw,4.6rem)] leading-[0.98]')}>
              <Lines lines={['Closer to', 'the people', 'who hire']} />
            </h2>
            <p className="mt-6 max-w-[44ch]">
              I bring employers to Black and Latinx students in tech, through openings shared only
              with us and practical workshops.
            </p>
          </div>
          <div className="relative col-span-12 md:col-span-7">
            <Photo
              src="colorstack-board"
              alt="The eight members of the ColorStack at UC board in suits, in low sunlight"
              className="relative aspect-[3/2]"
              speed={-0.04}
            />
            <Photo
              src="colorstack-outreach"
              alt="Two members of the ColorStack outreach team in suits and sunglasses"
              className="absolute bottom-[-52%] right-0 z-[2] aspect-[4/5] w-[42%] md:right-[4%]"
              speed={-0.17}
            />
          </div>
        </div>
        <dl className="mt-[60vw] grid grid-cols-3 gap-[clamp(1rem,3vw,4rem)] md:mt-[clamp(12rem,27vw,30rem)]">
          {[
            ['20+', 'employers we keep in touch with'],
            ['10+', 'exclusive opportunities every semester'],
            ['30+', 'students at each technical workshop'],
          ].map(([number, label], i) => (
            <div key={number} data-speed={i * -0.05}>
              <dt className="font-display text-[clamp(3rem,1rem+8vw,9.5rem)] font-bold leading-[0.9] tracking-[-0.05em]">
                {number}
              </dt>
              <dd className="mt-2.5 max-w-[22ch] max-md:text-small">{label}</dd>
            </div>
          ))}
        </dl>
        <Wave fill={DEEP} />
      </section>

      <section
        data-deep
        className={cn(SECTION, 'overflow-clip text-canvas')}
        style={{ backgroundColor: DEEP }}
      >
        <Org name="United Black Student Association" role="Programming Chair" />
        <h2
          aria-label="Rooms of 100, up to 300, and a seat at the table"
          className="mb-[clamp(3rem,6vw,6rem)] mt-[clamp(1rem,3vw,3rem)] font-display text-[10.6vw] font-bold leading-none tracking-[-0.045em] md:text-[clamp(2.15rem,8.1vw,9.6rem)]"
        >
          <Row from={-0.1} text="Rooms" photo="ubsa-stairs" after="of 100," />
          <Row from={0.1} photo="akwaaba" after="up to 300," />
          <Row from={-0.06} text="and a seat" photo="ubsa-board" />
          <Row from={0.05} text="at the table" />
        </h2>
        <div className="grid gap-10 md:grid-cols-2 md:gap-[8vw]">
          <div>
            <Story title="The big nights">
              I plan four or more signature events a semester. Over 100 people come to each one, and
              up to 300 for events like Akwaaba, which welcomes new Black students to campus.
            </Story>
          </div>
          <div>
            <Story title="The RoundTable">
              A recruiting dinner that sits each member down with the hiring managers they'd usually
              only meet through an application.
            </Story>
          </div>
        </div>
        <Wave fill={SAND} />
      </section>

      <section data-pile className="relative motion-safe:h-[360svh]">
        <div className="sticky top-0 flex h-svh flex-col overflow-clip px-gutter pt-20 md:justify-center md:pt-0 lg:pl-[14.5rem]">
          <Org name="Caribbean Coalition" role="Secretary" />
          <h2 className={cn(HEADING, 'text-[clamp(3rem,0.6rem+6.4vw,9rem)] leading-[0.88]')}>
            <Lines lines={['Home,', 'from', 'far away']} />
          </h2>
          <p className="mt-6 max-w-[44ch] md:max-w-[min(44ch,40vw)] lg:max-w-[min(44ch,28vw)]">
            I kept the records, set the agendas and got everyone what they needed before each
            meeting, so our time went to the culture and the people.
          </p>
          {FLYERS.map(({ src, alt, x, y, turn }, i) => (
            <img
              key={src}
              data-flyer
              src={`/leadership/${src}.webp`}
              alt={alt}
              loading="lazy"
              decoding="async"
              className="flyer"
              style={
                { '--x': x, '--y': y, '--turn': turn, '--spin': i % 2 ? 26 : -26 } as CSSProperties
              }
            />
          ))}
        </div>
      </section>

      <footer className="px-gutter py-12 text-small text-muted lg:pl-[14.5rem]">
        <p className="max-w-measure">
          Photos and flyers from{' '}
          {CREDITS.map(({ name, href }, i) => (
            <span key={name}>
              <a href={href} target="_blank" rel="noopener noreferrer" className="link-inline">
                {name}
              </a>
              {i < CREDITS.length - 2 ? ', ' : i === CREDITS.length - 2 ? ', and ' : ''}
            </span>
          ))}
          . ColorStack portraits by{' '}
          <a
            href="https://www.instagram.com/mukisa.jpg/"
            target="_blank"
            rel="noopener noreferrer"
            className="link-inline"
          >
            @mukisa.jpg
          </a>
          .
        </p>
      </footer>
    </main>
  )
}
