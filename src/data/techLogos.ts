import {
  siAngular,
  siBootstrap,
  siCplusplus,
  siDotnet,
  siFastapi,
  siGithubactions,
  siJsonwebtokens,
  siMysql,
  siOpenjdk,
  siPostgresql,
  siPython,
  siPytorch,
  siReact,
  siRender,
  siSpring,
  siSpringboot,
  siSupabase,
  siSwift,
  siTailwindcss,
  siVercel,
  siVite,
} from 'simple-icons'
import { awsLogo, azureLogo } from '@/lib/deviconLogos'

export interface TechLogo {
  path: string
  /** Side of the logo's square viewBox. */
  size: number
  color: string
}

const simple = ({ path, hex }: { path: string; hex: string }): TechLogo => ({
  path,
  size: 24,
  color: `#${hex}`,
})
const drawn = (path: string, color: string): TechLogo => ({ path, size: 24, color })
const azure: TechLogo = { path: azureLogo.path, size: 128, color: '#0078D4' }

/**
 * Logos for the case study spheres, by the name used in each project's stack.
 * A technology missing here has its name written out instead.
 */
export const techLogos: Record<string, TechLogo> = {
  React: simple(siReact),
  Vite: simple(siVite),
  Python: simple(siPython),
  FastAPI: simple(siFastapi),
  PostgreSQL: simple(siPostgresql),
  Supabase: simple(siSupabase),
  'AWS Glue': { path: awsLogo.path, size: 128, color: '#FF9900' },
  JWT: simple(siJsonwebtokens),
  Vercel: simple(siVercel),
  Render: simple(siRender),
  Java: simple(siOpenjdk),
  'Spring Boot': simple(siSpringboot),
  'Spring AI': simple(siSpring),
  MySQL: simple(siMysql),
  Angular: simple(siAngular),
  'Tailwind CSS': simple(siTailwindcss),
  '.NET 10': simple(siDotnet),
  Bootstrap: simple(siBootstrap),
  'GitHub Actions': simple(siGithubactions),
  'Azure App Service': azure,
  'Azure SQL': azure,
  Swift: simple(siSwift),
  'C++20': simple(siCplusplus),
  PyTorch: simple(siPytorch),
  // Simple Icons has no Microsoft Office logos, so these are plain symbols.
  'Power Automate': drawn('M2 4h5l6 8-6 8H2l6-8zM11 4h5l6 8-6 8h-5l6-8z', '#0066FF'),
  SharePoint: drawn(
    'M9 2a5.5 5.5 0 1 0 0 11a5.5 5.5 0 1 0 0-11zM18 9a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9zM9.5 15a3.8 3.8 0 1 0 0 7.6a3.8 3.8 0 1 0 0-7.6z',
    '#038387'
  ),
  Excel: drawn(
    'M2 3h20v18H2zM4.5 5.5v3.2h6V5.5zM13 5.5v3.2h6.5V5.5zM4.5 11v3h6v-3zM13 11v3h6.5v-3zM4.5 16.3v2.2h6v-2.2zM13 16.3v2.2h6.5v-2.2z',
    '#107C41'
  ),
  'QR codes': drawn(
    'M2 2h8v8H2zM4.2 4.2v3.6h3.6V4.2zM14 2h8v8h-8zM16.2 4.2v3.6h3.6V4.2zM2 14h8v8H2zM4.2 16.2v3.6h3.6v-3.6zM13 13h3v3h-3zM19 13h3v3h-3zM16 16h3v3h-3zM13 19h3v3h-3zM19 19h3v3h-3z',
    '#1F2A24'
  ),
}
