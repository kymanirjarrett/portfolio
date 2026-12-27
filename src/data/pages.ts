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
      'Software Kymani Jarrett has built: Vigil, an ETL observability platform, Clausify, an AI contract analysis platform, and recruitment automation for Bearcat Buddies.',
  },
  {
    path: '/projects/vigil',
    title: 'Vigil: ETL observability platform | Kymani Jarrett',
    description:
      'Case study: how Vigil monitors AWS Glue pipelines with statistical anomaly detection, role-based access, audit logging, and row-level security.',
  },
  {
    path: '/projects/clausify',
    title: 'Clausify: AI contract analysis | Kymani Jarrett',
    description:
      'Case study: how Clausify scores the risk of every clause in a contract, using a RAG pipeline with LangChain and Groq on Spring Boot, MySQL, and Angular.',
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
