export interface Shot {
  src: string
  alt: string
  /** Width and height, so the page holds its place while it loads. */
  size: [number, number]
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
  /** Pictures of it. The first one is also on its card. */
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
      'Vigil watches data pipelines and puts the health of every job on one screen. It flags runs that take far longer than usual and jobs that keep failing, and sends an alert.',
    how: "Each run is compared to that job's own history. More than two standard deviations slower than the others raises a flag, and so do two failures in a row. Every action lands in a log that the database only lets you add to, and row-level security covers every table. I built and ran it on AWS Glue in real time, then seeded it with sample data so it does not need a paid AWS plan.",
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
    shots: [
      {
        src: '/projects/vigil.webp',
        size: [2160, 1230],
        alt: "Vigil's home page, with a preview of its dashboard",
      },
      {
        src: '/projects/vigil-dash.webp',
        size: [1800, 1674],
        alt: "Vigil's pipeline health dashboard, with two anomalies that need attention",
      },
      {
        src: '/projects/vigil-posture.webp',
        size: [1800, 1862],
        alt: "Vigil's security posture page, showing a spike in failed logins",
      },
      {
        src: '/projects/vigil-audit.webp',
        size: [1800, 1190],
        alt: "Vigil's audit log, listing every action with its time and address",
      },
    ],
  },
  {
    id: 'clausify',
    title: 'Clausify',
    kind: 'AI contract analysis',
    description:
      'Clausify helps freelancers and small businesses read a contract before they sign it. Upload a PDF, and it scores the risk from 0 to 100 and points at the clauses behind that score.',
    how: 'An AI model on Groq, called through Spring AI, checks every contract against the same eight categories. Each flagged clause comes with the reason it matters and a fairer version to send back. The score is worked out in Java from those findings, not by the model. It also compares a clause to 104 standard ones, and one version of a contract to the next. The PDF itself is never stored.',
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
    shots: [
      { src: '/projects/clausify.webp', size: [2160, 1230], alt: "Clausify's home page" },
      {
        src: '/projects/clausify-analysis.webp',
        size: [1800, 1157],
        alt: 'A sample liability clause that Clausify scored 85 out of 100 for risk',
      },
      {
        src: '/projects/clausify-compare.webp',
        size: [1800, 1128],
        alt: 'Clausify comparing a clause to standard ones, and two versions of a contract',
      },
      {
        src: '/projects/clausify-steps.webp',
        size: [1800, 662],
        alt: 'How Clausify works: upload the PDF, get the analysis, negotiate with confidence',
      },
      {
        src: '/projects/clausify-risks.webp',
        size: [1800, 765],
        alt: 'The eight risk categories: payment terms, liability, indemnification, IP rights, termination, non-compete, confidentiality, and jurisdiction',
      },
    ],
  },
  {
    id: 'waypoint',
    title: 'Waypoint',
    kind: 'Travel guide on Azure',
    description:
      'Waypoint is a travel guide with a page for every destination: when to go, what a day there costs, how it is rated, and a photo of the place. I set up the project and its CI/CD, and designed the shared layout and design system.',
    how: "It is an ASP.NET Core MVC app that reads its destinations straight from Azure SQL. GitHub Actions builds, tests, and deploys it, and the app signs in to its database with a managed identity, so there are no stored passwords. The database is on Azure's free tier and sleeps when nobody visits, so the first visit can take about a minute.",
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
    shots: [
      {
        src: '/projects/waypoint.webp',
        size: [2160, 1230],
        alt: "Waypoint's home page, with a mountain lake",
      },
      {
        src: '/projects/waypoint-list.webp',
        size: [1800, 1798],
        alt: "Waypoint's destinations page, with cards for eight places from Banff to Venice",
      },
      {
        src: '/projects/waypoint-kyoto.webp',
        size: [1800, 1096],
        alt: "Waypoint's page for Kyoto, with a photo of red shrine gates",
      },
      {
        src: '/projects/waypoint-table.webp',
        size: [1800, 1131],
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
    how: 'A PyTorch model estimates the goals each side should score, and a multithreaded C++ engine plays out the rest of the season 20,000 times on the phone. I tested the model on 1,722 matches, each time using only the ones before it. It beats Dixon-Coles, a standard football model, but not the closing odds of the bookmakers.',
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
    shots: [
      {
        src: '/projects/subspot.webp',
        size: [2160, 1230],
        alt: 'Illustration of two screens of the Subspot app',
      },
      {
        src: '/projects/subspot-matches.webp',
        size: [1800, 1125],
        alt: 'Illustration of the Subspot app listing upcoming matches with their odds',
      },
      {
        src: '/projects/subspot-season.webp',
        size: [1800, 1125],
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
    shots: [
      {
        src: '/projects/bearcat-buddies.webp',
        size: [2160, 1230],
        alt: 'The four steps of the system, from the QR code scan to the live dashboard',
      },
    ],
  },
]
