export interface Shot {
  src: string
  alt: string
}

export interface Project {
  id: string
  title: string
  /** Used where the full title is too long. */
  shortTitle?: string
  kind: string
  /** What it is. */
  description: string
  /** How it works. */
  how: string
  stack: string[]
  liveUrl: string | null
  repoUrl: string | null
  inDevelopment: boolean
  /** Pictures of it. The first one also hangs in its window on the wall. */
  shots: [Shot, ...Shot[]]
}

/** Every project opens at its own address. */
export const projectPath = ({ id }: Pick<Project, 'id'>) => `/projects/${id}`

export const projects: Project[] = [
  {
    id: 'vigil',
    title: 'Vigil',
    kind: 'ETL observability platform',
    description:
      'Vigil watches data pipelines and puts the health of every job on one screen. It catches duration spikes and repeated failures, and sends an alert before they cascade downstream.',
    how: "Each run is compared to that job's own history, so a job that always takes 45 minutes stays quiet, and the same job taking 4 hours raises an alert. Every action lands in an append-only log, and row-level security covers every table. I built and ran it on AWS Glue in real time, then seeded it with sample data so it does not need a paid AWS plan.",
    stack: [
      'React',
      'Vite',
      'Python',
      'FastAPI',
      'PostgreSQL',
      'Supabase',
      'Alembic',
      'boto3',
      'AWS Glue',
      'JWT',
      'SendGrid',
      'Vercel',
      'Render',
    ],
    liveUrl: 'https://vigil-etl.vercel.app',
    repoUrl: 'https://github.com/kymanirjarrett/vigil',
    inDevelopment: false,
    shots: [
      { src: '/projects/vigil.webp', alt: "Vigil's home page, with a preview of its dashboard" },
      {
        src: '/projects/vigil-dash.webp',
        alt: "Vigil's pipeline health dashboard, with two anomalies that need attention",
      },
      {
        src: '/projects/vigil-posture.webp',
        alt: "Vigil's security posture page, showing a spike in failed logins",
      },
      {
        src: '/projects/vigil-audit.webp',
        alt: "Vigil's audit log, listing every action with its time and address",
      },
    ],
  },
  {
    id: 'clausify',
    title: 'Clausify',
    kind: 'AI contract analysis',
    description:
      'Clausify helps freelancers and small businesses read a contract before they sign it. Upload a PDF, and it scores the risk from 0 to 100.',
    how: 'Every contract is checked against the same eight categories, using Groq through Spring AI. Each flagged clause comes with the reason it matters and a fairer version to send back. It runs on Spring Boot and MySQL with an Angular front end. The text is read in memory, and the PDF is never stored.',
    stack: [
      'Java',
      'Spring Boot',
      'Spring AI',
      'MySQL',
      'Angular',
      'Tailwind CSS',
      'Groq',
      'GitHub Actions',
    ],
    liveUrl: 'https://clausifysolutions.vercel.app',
    repoUrl: 'https://github.com/kymanirjarrett/clausify',
    inDevelopment: true,
    shots: [
      { src: '/projects/clausify.webp', alt: "Clausify's home page" },
      {
        src: '/projects/clausify-analysis.webp',
        alt: 'A sample liability clause that Clausify scored 85 out of 100 for risk',
      },
      {
        src: '/projects/clausify-steps.webp',
        alt: 'How Clausify works: upload the PDF, get the analysis, negotiate with confidence',
      },
      {
        src: '/projects/clausify-risks.webp',
        alt: 'The eight risk categories: payment terms, liability, indemnification, IP rights, termination, non-compete, confidentiality, and jurisdiction',
      },
    ],
  },
  {
    id: 'waypoint',
    title: 'Waypoint',
    kind: 'Travel guide on Azure',
    description:
      'Waypoint is a travel guide with a page for every trip: when to go, what a day there costs, and photos of the place. I set up the project and its CI/CD, and designed the shared layout and design system.',
    how: "It is an ASP.NET Core MVC app that reads its destinations straight from Azure SQL. GitHub Actions builds, tests, and deploys it, and the app signs in to its database with a managed identity, so there are no stored passwords. It runs on Azure's free tier, so the first visit can take about a minute to wake up.",
    stack: [
      'ASP.NET Core MVC',
      '.NET 10',
      'Entity Framework Core',
      'SQL Server',
      'Bootstrap',
      'xUnit',
      'GitHub Actions',
      'Azure App Service',
      'Azure SQL',
    ],
    liveUrl: 'https://waypoint-e0dcgkgub6dpbfdv.westus-01.azurewebsites.net',
    repoUrl: 'https://github.com/kymanirjarrett/waypoint',
    inDevelopment: false,
    shots: [
      { src: '/projects/waypoint.webp', alt: "Waypoint's home page, with a mountain lake" },
      {
        src: '/projects/waypoint-list.webp',
        alt: "Waypoint's destinations page, with cards for Banff, Kyoto, Paris, and Prague",
      },
      {
        src: '/projects/waypoint-kyoto.webp',
        alt: "Waypoint's page for Kyoto, with a photo of red shrine gates",
      },
      {
        src: '/projects/waypoint-table.webp',
        alt: "Waypoint's destinations as a table, one row for each record in the database",
      },
    ],
  },
  {
    id: 'subspot',
    title: 'Subspot',
    kind: 'Premier League forecasts on iOS',
    description:
      'Subspot is an iOS app that forecasts the Premier League: the odds for every match, and for each club to win the title, finish in the top four, or go down.',
    how: 'A PyTorch model estimates the goals each side should score, and a multithreaded C++ engine plays out the rest of the season on the phone. I backtested that same engine over 1,722 matches. It beats Dixon-Coles, a standard football model, but not the closing odds of the bookmakers.',
    stack: [
      'Swift',
      'SwiftUI',
      'Core ML',
      'C++20',
      'Python',
      'PyTorch',
      'GoogleTest',
      'GitHub Actions',
    ],
    liveUrl: null,
    repoUrl: 'https://github.com/kymanirjarrett/subspot',
    inDevelopment: false,
    shots: [
      { src: '/projects/subspot.webp', alt: 'Illustration of two screens of the Subspot app' },
      {
        src: '/projects/subspot-matches.webp',
        alt: 'Illustration of the Subspot app listing upcoming matches with their odds',
      },
      {
        src: '/projects/subspot-season.webp',
        alt: 'Illustration of the Subspot app showing season odds for each club',
      },
    ],
  },
  {
    id: 'bearcat-buddies',
    title: 'Bearcat Buddies recruitment automation',
    shortTitle: 'Bearcat Buddies',
    kind: 'Power Automate system',
    description:
      "Bearcat Buddies is UC's largest tutoring pathway into Cincinnati Public Schools. I replaced its pen-and-paper recruitment with a system that runs itself.",
    how: 'A student scans a QR code, the ambassador who recruited them gets the credit, and a welcome email goes out. Quotas and attendance update on a live dashboard, so nobody counts paper forms. I also wrote the reset guide, so whoever comes after me can run it without any technical background.',
    stack: ['Power Automate', 'SharePoint', 'Excel', 'QR codes'],
    liveUrl: null,
    repoUrl: null,
    inDevelopment: false,
    shots: [
      {
        src: '/projects/bearcat-buddies.webp',
        alt: 'The four steps of the system, from the QR code scan to the live dashboard',
      },
    ],
  },
]
