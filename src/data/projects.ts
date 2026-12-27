export interface ProjectLink {
  label: string
  href: string
}

export interface Project {
  id: string
  title: string
  /** Used where the full title is too long. */
  shortTitle?: string
  kind: string
  description: string
  /** Extra line shown when space allows. */
  context?: string
  stack: string[]
  caseStudy: string | null
  liveUrl: string | null
  repoUrl: string | null
  inDevelopment: boolean
  /** What the project's window shows, at 1440 by 820. */
  preview: string
}

export const projects: Project[] = [
  {
    id: 'vigil',
    title: 'Vigil',
    kind: 'ETL observability platform',
    description:
      'Vigil is an ETL observability platform I built to monitor AWS Glue pipelines in real time. It catches duration spikes and repeated failures, sends alerts before they cascade downstream, and runs on a security foundation with role-based access, audit logging, and row-level security on every table.',
    stack: [
      'React',
      'Vite',
      'Python',
      'FastAPI',
      'PostgreSQL (Supabase)',
      'Alembic',
      'boto3',
      'AWS Glue',
      'JWT',
      'SendGrid',
      'Vercel',
      'Render',
    ],
    caseStudy: '/projects/vigil',
    liveUrl: 'https://vigil-etl.vercel.app',
    repoUrl: 'https://github.com/kymanirjarrett/vigil',
    inDevelopment: false,
    preview: '/projects/vigil.webp',
  },
  {
    id: 'clausify',
    title: 'Clausify',
    kind: 'AI contract analysis',
    description:
      'Clausify is an AI contract analysis platform for freelancers and small businesses. Upload a contract and it scores the risk of every clause against industry-standard language, using a RAG pipeline built with LangChain and the Groq API. It runs on Spring Boot and MySQL with an Angular front end, and only ever stores the extracted text, never the contract itself. Currently in active development.',
    stack: [
      'Spring Boot',
      'Spring Data JPA',
      'MySQL',
      'Angular',
      'Tailwind CSS',
      'LangChain',
      'Groq',
    ],
    caseStudy: '/projects/clausify',
    liveUrl: 'https://clausifysolutions.vercel.app',
    repoUrl: 'https://github.com/kymanirjarrett/clausify',
    inDevelopment: true,
    preview: '/projects/clausify.webp',
  },
  {
    id: 'waypoint',
    title: 'Waypoint',
    kind: 'Travel guide on Azure',
    description:
      'Waypoint is a travel guide I built with two teammates on ASP.NET Core MVC. I set up the project and its CI/CD, designed the shared layout and design system, and deployed it to Azure, where the app signs in to its database with a managed identity, so there are no stored passwords.',
    context: "It runs on Azure's free tier, so the first visit can take about a minute to wake up.",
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
    caseStudy: null,
    liveUrl: 'https://waypoint-e0dcgkgub6dpbfdv.westus-01.azurewebsites.net',
    repoUrl: 'https://github.com/kymanirjarrett/waypoint',
    inDevelopment: false,
    preview: '/projects/waypoint.webp',
  },
  {
    id: 'subspot',
    title: 'Subspot',
    kind: 'Premier League forecasts on iOS',
    description:
      "Subspot is an iOS app that forecasts the Premier League. A PyTorch model estimates each side's expected goals, and a multithreaded C++ engine simulates the rest of the season on the phone for title, top-four, and relegation odds. The app runs the same engine that I backtested over 1,722 matches.",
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
    caseStudy: null,
    liveUrl: null,
    repoUrl: 'https://github.com/kymanirjarrett/subspot',
    inDevelopment: false,
    preview: '/projects/subspot.webp',
  },
  {
    id: 'bearcat-buddies',
    title: 'Bearcat Buddies recruitment automation',
    shortTitle: 'Bearcat Buddies',
    kind: 'Power Automate system',
    description:
      "I replaced Bearcat Buddies' pen-and-paper recruitment process with a Power Automate system that credits every sign-up to the ambassador who recruited them, sends automatic welcome emails, and tracks quotas and attendance on a live dashboard. I also wrote the reset guide so whoever comes after me can run it without any technical background.",
    context: "Bearcat Buddies is UC's largest tutoring pathway into Cincinnati Public Schools.",
    stack: ['Power Automate', 'SharePoint', 'Excel', 'QR codes'],
    caseStudy: null,
    liveUrl: null,
    repoUrl: null,
    inDevelopment: false,
    preview: '/projects/bearcat-buddies.webp',
  },
]
