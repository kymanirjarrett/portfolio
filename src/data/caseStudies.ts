export interface CaseSection {
  title: string
  text: string
  /** The project's technologies behind this section. The sphere brings them to the front. */
  uses: string[]
  /** `focus` is the part of the picture to keep when it is cropped. */
  picture?: { src: string; alt: string; focus?: string }
  /** Steps in order, each naming how it is reached from the one before. */
  flow?: { name: string; does: string; via?: string }[]
  /** Log loss of each forecaster. Lower is better. */
  scores?: { name: string; value: number; own?: boolean }[]
}

/** Each project's story, by project id. Every name in `uses` is in that project's stack. */
export const caseStudies: Record<string, CaseSection[]> = {
  vigil: [
    {
      title: 'Pipelines fail quietly',
      text: 'A job stalls, data goes stale, and nobody downstream knows until something breaks visibly, sometimes hours later. Vigil puts the health of every job on one screen.',
      uses: ['React', 'Vite'],
      picture: {
        src: '/projects/vigil-dash.webp',
        alt: "Vigil's pipeline health dashboard, with two anomalies that need attention",
      },
    },
    {
      title: 'It learns what normal is',
      text: "Each run is compared to that job's own history. A job that always takes 45 minutes stays quiet. The same job taking 4 hours raises an alert.",
      uses: ['Python', 'FastAPI', 'SendGrid'],
    },
    {
      title: 'It watches for break-ins too',
      text: 'Failed logins are tracked, including ones for emails with no account, so credential stuffing shows up.',
      uses: ['FastAPI', 'JWT'],
      picture: {
        src: '/projects/vigil-posture.webp',
        alt: "Vigil's security posture page, showing a spike in failed logins",
      },
    },
    {
      title: 'Built on AWS, then seeded',
      text: "Vigil was built and ran on AWS Glue, watching pipelines in real time. I later seeded it with sample data so I wouldn't have to pay for an AWS plan.",
      uses: ['AWS Glue', 'boto3'],
    },
    {
      title: 'Nothing gets erased',
      text: 'Every action lands in a log that can only be added to. Row-level security is turned on in the same migration that creates each table.',
      uses: ['PostgreSQL', 'Supabase', 'Alembic'],
      picture: {
        src: '/projects/vigil-audit.webp',
        alt: "Vigil's audit log, listing every action with its time and address",
      },
    },
  ],
  clausify: [
    {
      title: 'Risk you can see',
      text: 'Each flagged clause comes with a score, the reason it matters, and a fairer version to send back.',
      uses: ['Groq', 'Spring AI'],
      picture: {
        src: '/projects/clausify-analysis.webp',
        alt: 'A sample liability clause that Clausify scored 85 out of 100 for risk',
      },
    },
    {
      title: 'Three steps',
      text: 'Upload the PDF, get the analysis, negotiate. A 10-page contract takes about two to three minutes.',
      uses: ['Angular', 'Tailwind CSS'],
      picture: {
        src: '/projects/clausify-steps.webp',
        alt: 'How Clausify works: upload the PDF, get the analysis, negotiate with confidence',
      },
    },
    {
      title: 'Your contract is not kept',
      text: 'Contracts are often confidential. The text is read in memory and the file is thrown away. Only you can open your results.',
      uses: ['Java', 'Spring Boot', 'MySQL'],
    },
    {
      title: 'Eight places to look',
      text: 'From payment terms to jurisdiction, every contract is checked against the same eight categories.',
      uses: ['Groq', 'Spring Boot'],
      picture: {
        src: '/projects/clausify-risks.webp',
        alt: 'The eight risk categories: payment terms, liability, indemnification, IP rights, termination, non-compete, confidentiality, and jurisdiction',
      },
    },
  ],
  waypoint: [
    {
      title: 'One look, three people',
      text: "I built the shared layout and design system first, so every teammate's pages would match.",
      uses: ['ASP.NET Core MVC', 'Bootstrap'],
      picture: {
        src: '/projects/waypoint-list.webp',
        alt: "Waypoint's destinations page, with cards for Banff, Kyoto, Paris, and Prague",
      },
    },
    {
      title: 'A deploy with no passwords',
      text: 'A leaked password is an easy way into an app, so Waypoint has none to leak.',
      uses: ['GitHub Actions', 'Azure App Service', 'Azure SQL'],
      flow: [
        { name: 'GitHub', does: 'Builds, tests, deploys' },
        { name: 'App Service', does: 'Runs the site', via: 'OpenID Connect' },
        { name: 'Azure SQL', does: 'Stores the data', via: 'Managed identity' },
      ],
    },
    {
      title: 'Every trip has a page',
      text: 'Photos are credited, and every page works by keyboard.',
      uses: ['.NET 10', 'ASP.NET Core MVC'],
      picture: {
        src: '/projects/waypoint-kyoto.webp',
        alt: "Waypoint's page for Kyoto, with a photo of red shrine gates",
        focus: '50% 60%',
      },
    },
    {
      title: 'Straight from the database',
      text: "The running app can read and write rows but cannot change the database's structure.",
      uses: ['Entity Framework Core', 'SQL Server', 'xUnit'],
      picture: {
        src: '/projects/waypoint-table.webp',
        alt: "Waypoint's destinations as a table, one row for each record in the database",
      },
    },
  ],
  subspot: [
    {
      title: 'Every match, in odds',
      text: 'A PyTorch model estimates the goals each side should score, and the app turns that into odds.',
      uses: ['Swift', 'SwiftUI', 'Core ML'],
      picture: {
        src: '/projects/subspot-matches.webp',
        alt: 'Illustration of the Subspot app listing upcoming matches with their odds',
        focus: '50% 20%',
      },
    },
    {
      title: 'How good is it?',
      text: "Over 1,722 matches it beats Dixon-Coles, a standard football model. It doesn't beat the bookmakers' closing odds.",
      uses: ['PyTorch', 'Python'],
      scores: [
        { name: 'Dixon-Coles', value: 0.9828 },
        { name: 'Subspot', value: 0.9734, own: true },
        { name: 'Closing odds', value: 0.9472 },
      ],
    },
    {
      title: 'The season, played out',
      text: 'A C++ engine simulates about 327,000 seasons a second on an Apple M4, and the same engine runs on the phone.',
      uses: ['C++20', 'GoogleTest'],
      picture: {
        src: '/projects/subspot-season.webp',
        alt: 'Illustration of the Subspot app showing season odds for each club',
        focus: '50% 20%',
      },
    },
  ],
  'bearcat-buddies': [
    {
      title: 'From a scan to a dashboard',
      text: 'A student scans a code, the ambassador gets the credit, and a welcome email goes out.',
      uses: ['QR codes', 'Power Automate'],
      picture: {
        src: '/projects/bearcat-buddies.webp',
        alt: 'The four steps of the system, from the QR code scan to the live dashboard',
      },
    },
    {
      title: 'Quotas, live',
      text: 'Sign-ups and attendance update by themselves, so nobody has to count paper forms.',
      uses: ['Excel', 'SharePoint'],
    },
    {
      title: 'Made to outlast me',
      text: 'I wrote a reset guide so whoever comes next can run it without any technical background.',
      uses: ['Power Automate', 'SharePoint'],
    },
  ],
}
