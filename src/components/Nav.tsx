import { useEffect, useState, type CSSProperties } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import PixelMark from '@/components/PixelMark'
import { SocialLinks } from '@/components/SocialIcons'
import Tooltip from '@/components/Tooltip'
import { useCommandMenu } from '@/contexts/CommandMenuContext'
import { isApplePlatform } from '@/lib/platform'
import { cn } from '@/lib/utils'

const navItems = [
  { label: 'Experience', href: '/experience' },
  { label: 'Projects', href: '/projects' },
  { label: 'Leadership', href: '/leadership' },
]

const Delimiter = () => <span aria-hidden="true" className="h-3.5 w-0.5 rounded-full bg-accent" />

/** What the Projects link says inside a case study. */
const BackToProjects = () => (
  <>
    <span className="text-accent">Back to</span> <Delimiter /> Projects
  </>
)

export default function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [apple, setApple] = useState(false)
  const location = useLocation()
  const commandMenu = useCommandMenu()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setMenuOpen(false)
  }, [location])

  // Read after mount: the platform is only known in the browser.
  useEffect(() => setApple(isApplePlatform()), [])

  function isCurrent(href: string) {
    return location.pathname === href || location.pathname.startsWith(`${href}/`)
  }

  const shortcut = apple ? '⌘K' : 'Ctrl K'
  const home = location.pathname === '/'
  const caseStudy = location.pathname.startsWith('/projects/')

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-40 transition-[background-color,box-shadow] duration-300',
        // Solid everywhere but the homepage, whose hero is designed to sit under a
        // clear nav; elsewhere content scrolls beneath it.
        scrolled || menuOpen || !home
          ? 'bg-canvas/90 shadow-[0_1px_0_rgb(31_42_36/0.08)] backdrop-blur-sm'
          : 'bg-transparent',
        // Inner pages swap the bar for a rail down the left side on large screens.
        !home && 'lg:right-auto lg:bg-transparent lg:shadow-none lg:backdrop-blur-none'
      )}
    >
      {!home && (
        <nav aria-label="Main" className="hidden pl-gutter pt-6 lg:block">
          <div className="enter-side flex items-center gap-3 [--delay:350ms]">
            <Tooltip label="Home" align="start">
              <Link
                to="/"
                aria-label="Kymani Jarrett, home"
                className="-m-2 rounded-md p-2 text-ink transition-colors hover:text-accent"
              >
                <PixelMark className="h-6 w-auto" />
              </Link>
            </Tooltip>
            <SocialLinks size={18} />
          </div>
          <ul className="mt-4">
            {navItems.map(({ label, href }, i) => (
              <li
                key={href}
                className="enter-side"
                style={{ '--delay': `${350 + (i + 1) * 80}ms` } as CSSProperties}
              >
                <Link
                  to={href}
                  aria-current={location.pathname === href ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2 py-0.5 font-display transition-colors',
                    isCurrent(href) ? 'font-semibold text-ink' : 'text-muted hover:text-ink'
                  )}
                >
                  {caseStudy && href === '/projects' ? (
                    <BackToProjects />
                  ) : (
                    <>
                      {label}
                      {isCurrent(href) && <Delimiter />}
                    </>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <nav
        aria-label="Main"
        className={cn(
          'enter-down flex [--delay:350ms] h-16 items-center justify-between px-gutter',
          !home && 'lg:hidden'
        )}
      >
        <Tooltip label="Home" align="start">
          <Link
            to="/"
            aria-label="Kymani Jarrett, home"
            className="-m-2 rounded-md p-2 text-ink transition-colors hover:text-accent"
          >
            <PixelMark className="h-6 w-auto" />
          </Link>
        </Tooltip>

        {caseStudy && (
          <Link
            to="/projects"
            className="flex min-h-11 items-center gap-2 font-display font-semibold text-ink"
          >
            <BackToProjects />
          </Link>
        )}

        <div className={cn('hidden items-center gap-8', home && 'md:flex')}>
          <ul className="flex items-center gap-7">
            {navItems.map(({ label, href }) => (
              <li key={href}>
                <Link
                  to={href}
                  aria-current={isCurrent(href) ? 'page' : undefined}
                  className={cn(
                    'font-display font-medium transition-colors',
                    isCurrent(href)
                      ? 'text-ink underline decoration-accent decoration-2 underline-offset-8'
                      : 'text-muted hover:text-ink'
                  )}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            <SocialLinks />
            <Tooltip label="Command menu" align="end">
              <button
                type="button"
                onClick={commandMenu.toggle}
                aria-keyshortcuts="Meta+K Control+K"
                className="ml-1 rounded-md px-2 py-1 font-mono text-[0.75rem] text-muted ring-1 ring-inset ring-ink/15 transition-colors hover:text-ink hover:ring-ink/30"
              >
                <span className="sr-only">Open command menu</span>
                <kbd aria-hidden="true" className="font-mono">
                  {shortcut}
                </kbd>
              </button>
            </Tooltip>
          </div>
        </div>

        <button
          type="button"
          className={cn('-mr-2 p-2 text-ink', home ? 'md:hidden' : 'lg:hidden')}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenuOpen((v) => !v)}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {menuOpen && (
        <div
          id="mobile-menu"
          className={cn(
            'border-t border-ink/10 px-gutter pb-8 pt-4',
            home ? 'md:hidden' : 'lg:hidden'
          )}
        >
          <ul className="mb-6 flex flex-col">
            {navItems.map(({ label, href }) => (
              <li key={href}>
                <Link
                  to={href}
                  aria-current={isCurrent(href) ? 'page' : undefined}
                  className="block py-3 font-display text-xl font-semibold text-ink"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <SocialLinks className="-ml-2.5" size={22} tooltips={false} />
        </div>
      )}
    </header>
  )
}
