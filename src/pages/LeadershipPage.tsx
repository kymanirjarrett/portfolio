import { useEffect, useRef, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Lines, Org, Photo, Story, Wave } from '@/components/leadership/parts'
import { useParallax } from '@/components/leadership/useParallax'
import { cn, savesData } from '@/lib/utils'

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
  "I improve students' grades in the classroom, get undergrads into rooms where companies are hiring, and people into places that feel like home."

/** The numbers count up when they come on screen (useParallax). */
const NUMBERS = [
  ['20+', 'employers we keep in touch with'],
  ['10+', 'exclusive opportunities every semester'],
  ['30+', 'students at each technical workshop'],
]

const BIG_EVENTS = [
  [
    'Back to School Cookout',
    'The first chance of the year to meet everyone, enjoy some good food and have a great time.',
  ],
  [
    'Akwaaba',
    'Twi for “welcome”. The Akwaaba celebration welcomes over 300 students to campus each year.',
  ],
  ['Kuamka', 'Our Black History Month celebration, with a leadership competition and a ball.'],
  [
    'The RoundTable',
    "A recruiting dinner that seats members with hiring managers they'd usually only meet through an application.",
  ],
]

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
    src: 'jamaica-flag',
    alt: 'Kymani Jarrett holding up a Jamaican flag in a classroom',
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
  { name: 'UC Resident Education & Development', href: 'https://www.instagram.com/uofcincy_red/' },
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
      {/* Spaces keep the words apart when the heading is read as one string. */}
      {text}{' '}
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
      {after}{' '}
    </span>
  )
}

export default function LeadershipPage() {
  const ref = useRef<HTMLElement>(null)
  useParallax(ref)

  // Once the first screen is complete, the other photos load one at a time, so a fast scroll finds
  // them. All at once they would hold up the next page for a visitor who clicks on.
  useEffect(() => {
    if (savesData()) return
    let here = true
    async function loadRest() {
      const images = [...ref.current!.querySelectorAll('img')]
      const opening = images.filter((image) => image.loading === 'eager')
      await Promise.allSettled(opening.map((image) => image.decode()))
      for (const image of images) {
        if (!here) return
        if (opening.includes(image)) continue
        image.fetchPriority = 'low'
        image.loading = 'eager'
        await image.decode().catch(() => {})
      }
    }
    void loadRest()
    return () => void (here = false)
  }, [])

  return (
    <main ref={ref} id="main-content" className="relative isolate overflow-x-clip bg-canvas">
      <section
        data-opening
        className={cn(SECTION, 'min-h-[190svh] pt-32 md:min-h-[178svh] lg:pt-40')}
      >
        <div
          aria-hidden="true"
          className="sea-both-sides enter-fade absolute inset-x-0 top-0 -z-10 h-[130svh]"
        />
        <h1 className="relative z-[3] ml-auto w-fit font-display text-[clamp(3.2rem,1.2rem+9vw,11rem)] font-bold leading-[0.88] tracking-[-0.03em]">
          <Lines lines={['Outside', 'of code']} />
        </h1>
        <Photo
          src="ubsa-classroom"
          alt="The United Black Student Association board in suits, seated in a classroom"
          className="absolute left-[5vw] top-[33svh] z-[2] aspect-[2/3] w-[50vw] md:left-[max(14.5rem,17vw)] md:top-[13svh] md:w-[min(24vw,44svh)]"
          speed={-0.1}
          lean={16}
          whole
        />
        <Photo
          src="kymani"
          alt="Kymani Jarrett in a black suit, hands behind his back"
          className="absolute right-[5vw] top-[40svh] z-[1] aspect-[4/5] w-[35vw] md:right-[34vw] md:top-[52svh] md:w-[18vw]"
          speed={-0.22}
          lean={30}
        />
        <Photo
          src="caribbean-board"
          alt="The Caribbean Coalition board laughing together at a market bar"
          className="absolute right-[5vw] top-[72svh] z-[4] aspect-[5/4] w-[54vw] md:right-[6vw] md:top-[60svh] md:w-[24vw]"
          speed={-0.3}
          lean={46}
        />
        <Photo
          src="ra-staff"
          alt="Kymani Jarrett and two other resident assistants in red polos, all pointing at each other"
          className="absolute left-[5vw] top-[88svh] z-[3] aspect-[3/4] w-[38vw] md:left-[max(16rem,20vw)] md:top-[80svh] md:w-[18vw]"
          speed={-0.16}
          lean={22}
        />
        <Photo
          src="akwaaba"
          alt="Hundreds of students packed into the hall at Akwaaba"
          className="absolute right-[4vw] top-[158svh] z-[3] aspect-video w-[86vw] md:left-gutter md:top-[138svh] md:w-[46vw] lg:left-[14.5rem] lg:w-[31vw] xl:w-[38vw]"
          speed={-0.12}
          lean={30}
        />
        <p
          data-words
          className="relative z-[3] mt-[96svh] font-display text-[clamp(1.5rem,1rem+2.1vw,3.1rem)] font-semibold leading-[1.14] tracking-[-0.02em] md:ml-auto md:mt-[92svh] md:w-[38vw]"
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
              <Lines lines={['Getting', 'residents to know', 'each other']} />
            </h2>
            <div
              data-windows
              role="img"
              aria-label={`${RESIDENTS} lit windows, one for each resident`}
              className="mt-10 grid w-[86%] max-w-md grid-cols-10 gap-[clamp(5px,0.7vw,11px)]"
            >
              {Array.from({ length: RESIDENTS }, (_, i) => (
                <i key={i} className="lit-window" />
              ))}
            </div>
            <p className="mt-3 text-small">One light for each of my {RESIDENTS} residents.</p>
            <p className="mt-6 max-w-[44ch] md:max-w-[min(44ch,86%)]">
              I plan several events a semester, built around the involvement, wellness and academics
              of my residents. College students need a consistent resource, and I give that to every
              individual in my community.
            </p>
          </div>
          <div className="relative col-span-12 max-md:mt-8 md:col-span-6 md:mt-[4vw]">
            <Photo
              src="verge"
              alt="The front doors of The Verge, the residence hall where Kymani is a resident assistant"
              className="relative aspect-[3/2]"
              speed={-0.05}
            />
            <Photo
              src="red-staff"
              alt="Resident assistants in red polos, together on a staircase"
              className="relative z-[2] -mt-[12%] ml-[4%] aspect-[7/4] w-[64%] md:-ml-[9%]"
              speed={-0.14}
            />
          </div>
        </div>
        <Wave fill={SEA} />
      </section>

      <section className={SECTION} style={{ backgroundColor: SEA }}>
        <div className={cn(COLUMNS, 'gap-y-12')}>
          <div className="relative z-[3] col-span-12 md:order-2 md:col-span-5 md:pl-[2vw]">
            <Org name="ColorStack @ UC" role="Corporate Outreach Chair" />
            <h2 className={cn(HEADING, 'text-[clamp(2.2rem,1rem+2.6vw,4.2rem)] leading-[0.98]')}>
              <Lines lines={['Better career', 'readiness and', 'technical', 'preparation']} />
            </h2>
            <p className="mt-6 max-w-[44ch]">
              I lead the chapter's corporate partnerships. I reach out to local and national tech
              companies and keep those relationships going, which brings our members sponsored
              events, funding, and recruiting pipelines open only to them.
            </p>
            <p className="mt-4 max-w-[44ch]">
              Every semester we run technical workshops with recruiters, bi-weekly LeetCode
              sessions, mock interviews, and engineering deep dives. After each event I send our
              partners a report on what it did, so they stay with us all year.
            </p>
          </div>
          <Photo
            src="colorstack-jpmorgan"
            alt="ColorStack members and JPMorganChase recruiters together on the steps of a campus hall"
            className="relative col-span-12 aspect-[1.44] md:col-span-7"
            speed={-0.04}
            whole
          />
          <Photo
            src="colorstack-steps"
            alt="The ColorStack at UC board in suits, smiling on an outdoor staircase"
            className="relative col-span-5 aspect-[2/3] md:order-3 md:col-span-4 md:col-start-2"
            speed={-0.12}
            whole
          />
          <Photo
            src="colorstack-board"
            alt="The eight members of the ColorStack at UC board standing in low sunlight"
            className="relative col-span-7 aspect-[3/2] self-center md:order-3 md:col-span-7"
            speed={-0.05}
            whole
          />
        </div>
        <dl className="mt-[clamp(4rem,9vw,9rem)] grid grid-cols-3 gap-[clamp(1rem,3vw,4rem)]">
          {NUMBERS.map(([number, label], i) => (
            <div key={number} data-speed={i * -0.05}>
              <dt className="font-display text-[clamp(3rem,1rem+8vw,9.5rem)] font-bold leading-[0.9] tracking-[-0.05em]">
                <span data-count>{number}</span>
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
          aria-label="Rooms of 100, over 300, and a seat at the table"
          className="mb-[clamp(3rem,6vw,6rem)] mt-[clamp(1rem,3vw,3rem)] font-display text-[10.6vw] font-bold leading-none tracking-[-0.045em] md:text-[clamp(2.15rem,8.1vw,9.6rem)]"
        >
          <Row from={-0.1} text="Rooms" photo="ubsa-stairs" after="of 100," />
          <Row from={0.1} photo="ubsa-market" after="over 300," />
          <Row from={-0.06} text="and a seat" photo="ubsa-theater" />
          <Row from={0.05} text="at the table" />
        </h2>
        <p className="max-w-[34ch] font-display text-[clamp(1.4rem,1rem+1.4vw,2.4rem)] font-semibold leading-[1.2] tracking-[-0.02em]">
          University feels like home when there is always something to show up to. I plan the events
          that give students a familiar community, all year round.
        </p>
        <div className={cn(COLUMNS, 'mt-[clamp(4rem,8vw,8rem)] gap-y-10')}>
          <Photo
            src="ubsa-akwaaba-2026"
            alt="UBSA board members at Akwaaba 2026, holding a poster about the organization"
            className="relative col-span-12 aspect-[3/2] md:col-span-7"
            speed={-0.05}
            whole
          />
          <div className="col-span-12 md:col-span-5 md:pl-[2vw]">
            <h3 className="heading-card">Our Biggest Events</h3>
            <dl className="mt-6 grid gap-5">
              {BIG_EVENTS.map(([name, what]) => (
                <div key={name}>
                  <dt className="font-semibold">{name}</dt>
                  <dd className="mt-1 max-w-[44ch]">{what}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <div className={cn(COLUMNS, 'mt-[clamp(4rem,8vw,8rem)] gap-y-10')}>
          <div className="col-span-12 md:col-span-5 md:self-center">
            <h3 className="heading-card">And the ones in between</h3>
            <p className="mt-4 max-w-[44ch]">
              Wild 'N Out. UBSA Week. Battle of the Sexes. Hot Takes. Movie nights. These are
              smaller, and they come around far more often.
            </p>
            <p className="mt-4 max-w-[44ch]">
              They matter just as much. A student can come alone on a weeknight, laugh for two
              hours, and already know people by the time the next big one comes.
            </p>
          </div>
          <Photo
            src="ubsa-night"
            alt="About fifty students together at the end of an evening event in the Cultural Center"
            className="relative col-span-12 aspect-[4/3] md:col-span-7"
            speed={-0.08}
            whole
          />
        </div>
        <Wave fill={SAND} />
      </section>

      {/* Pinned behind both the pile and the credits, so the water never shows an edge. */}
      <div className="relative">
        <div aria-hidden="true" className="sea-corner sticky top-0 -z-10 -mb-[100svh] h-svh" />
        <section data-pile className="relative motion-safe:h-[415svh]">
          <div className="sticky top-0 flex h-svh flex-col overflow-clip px-gutter pt-20 md:justify-center md:pt-0 lg:pl-[14.5rem]">
            <Org name="Caribbean Coalition" role="Secretary" />
            <h2 className={cn(HEADING, 'text-[clamp(3rem,0.6rem+6.4vw,9rem)] leading-[0.88]')}>
              <Lines lines={['Home,', 'from', 'far away']} />
            </h2>
            <p className="mt-6 max-w-[44ch] md:max-w-[min(44ch,40vw)] lg:max-w-[min(44ch,28vw)]">
              I coordinated events to keep the Caribbean roots thriving, and set the agendas before
              every meeting. That way our time went to the culture and the people.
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
                  {
                    '--x': x,
                    '--y': y,
                    '--turn': turn,
                    '--spin': i % 2 ? 26 : -26,
                  } as CSSProperties
                }
              />
            ))}
          </div>
        </section>

        <footer className="px-gutter pb-12 pt-4 text-small lg:pl-[14.5rem]">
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
            .
          </p>
        </footer>
      </div>
    </main>
  )
}
