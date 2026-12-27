/** Every page's address, title, and search description. The build prerenders this list. */
export interface Page {
  path: string
  title: string
  description: string
}

export const SITE_URL = 'https://kymanij.vercel.app'

export const pages: Page[] = [
  {
    path: '/',
    title: 'Kymani Jarrett - Software Engineer',
    description:
      'Software engineer studying IT and Cybersecurity at the University of Cincinnati. Previously a Software Engineer Intern at The J.M. Smucker Company.',
  },
  {
    path: '/experience',
    title: 'Experience | Kymani Jarrett',
    description:
      "Kymani Jarrett's education at the University of Cincinnati and software engineering internships at The J.M. Smucker Company, the UC IT Solutions Center, and Toyz Electronics.",
  },
  {
    path: '/projects',
    title: 'Projects | Kymani Jarrett',
    description:
      'Software Kymani Jarrett has built: Vigil (ETL observability), Clausify (AI contract analysis), Waypoint (travel), Subspot (football forecasts), and more.',
  },
  {
    path: '/projects/vigil',
    title: 'Vigil: ETL observability platform | Kymani Jarrett',
    description:
      'Case study: how Vigil watches data pipelines with statistical anomaly detection, an append-only audit log, and row-level security, built on AWS Glue.',
  },
  {
    path: '/projects/clausify',
    title: 'Clausify: AI contract analysis | Kymani Jarrett',
    description:
      'Case study: how Clausify scores the risk in a contract and suggests fairer wording, using Groq through Spring AI on Spring Boot, MySQL, and Angular.',
  },
  {
    path: '/projects/waypoint',
    title: 'Waypoint: travel guide on Azure | Kymani Jarrett',
    description:
      'Case study: a travel guide on ASP.NET Core MVC and Azure, deployed by GitHub Actions with OpenID Connect and a managed identity, so it stores no passwords.',
  },
  {
    path: '/projects/subspot',
    title: 'Subspot: Premier League forecasts on iOS | Kymani Jarrett',
    description:
      'Case study: an iOS app that forecasts the Premier League with a PyTorch model and a multithreaded C++ season simulator, backtested over 1,722 matches.',
  },
  {
    path: '/projects/bearcat-buddies',
    title: 'Bearcat Buddies: recruitment automation | Kymani Jarrett',
    description:
      'Case study: replacing pen-and-paper tutor recruitment with a Power Automate system that credits sign-ups, sends welcome emails, and tracks quotas live.',
  },
  {
    path: '/leadership',
    title: 'Leadership | Kymani Jarrett',
    description:
      "Kymani Jarrett's leadership at the University of Cincinnati, including ColorStack @ UC, Bearcat Buddies, and the United Black Student Association.",
  },
]

export const notFound: Page = {
  path: '/404',
  title: 'Page not found | Kymani Jarrett',
  description: 'This page does not exist.',
}
