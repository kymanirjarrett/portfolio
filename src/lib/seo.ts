import { notFound, pages, SITE_URL, type Page } from '@/data/pages'
import { projectPath, projects } from '@/data/projects'
import { EMAIL, GITHUB_URL, LINKEDIN_URL } from '@/lib/contact'

// Used only while prerendering, so none of this reaches the browser bundle.

const PERSON_ID = `${SITE_URL}/#person`
const IMAGE = `${SITE_URL}/link-preview.png`

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

const urlOf = (path: string) => (path === '/' ? SITE_URL : SITE_URL + path)

const person = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: 'Kymani Jarrett',
  url: SITE_URL,
  sameAs: [GITHUB_URL, LINKEDIN_URL],
  email: EMAIL,
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'University of Cincinnati' },
  jobTitle: 'Software Engineer',
  // prettier-ignore
  knowsAbout: [
    'Java', 'Python', 'TypeScript', 'JavaScript', 'SQL', 'C#',
    'Spring Boot', 'Spring Data JPA', 'React', 'Angular', 'Node.js', 'Express',
    'FastAPI', 'ASP.NET MVC', 'Tailwind CSS',
    'AWS Glue', 'Amazon S3', 'Amazon Athena', 'AWS Lambda', 'AWS Step Functions',
    'AWS CloudFormation', 'Azure', 'Apache Spark', 'PostgreSQL', 'MySQL',
    'LangChain', 'Retrieval-augmented generation', 'Git', 'GitHub Actions', 'Docker',
  ],
}

/** The page's place in the site: Home, then each parent, then the page itself. */
function breadcrumbs(page: Page) {
  const trail = pages.filter((p) => p.path === '/' || `${page.path}/`.startsWith(`${p.path}/`))
  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: p.path === '/' ? 'Home' : p.title.split(' | ').pop(),
      item: urlOf(p.path),
    })),
  }
}

function structuredData(page: Page) {
  if (page.path === '/') return [{ '@type': 'ProfilePage', url: SITE_URL, mainEntity: person }]
  const project = projects.find((p) => projectPath(p) === page.path)
  return [
    breadcrumbs(page),
    ...(project
      ? [
          {
            '@type': project.repoUrl ? 'SoftwareSourceCode' : 'CreativeWork',
            name: project.title,
            description: project.description,
            url: urlOf(page.path),
            ...(project.repoUrl && { codeRepository: project.repoUrl }),
            keywords: project.stack,
            author: { '@type': 'Person', '@id': PERSON_ID, name: person.name, url: SITE_URL },
          },
        ]
      : []),
  ]
}

/** Everything in <head> that differs from page to page. */
export function headFor(page: Page): string {
  const title = escape(page.title)
  const description = escape(page.description)
  if (page === notFound) return `<title>${title}</title>\n<meta name="robots" content="noindex" />`

  const url = urlOf(page.path)
  // A link shared elsewhere has no tab beside it to say whose site it is.
  const shared = page.path === '/' ? title : `${title} | Kymani Jarrett`
  const data = { '@context': 'https://schema.org', '@graph': structuredData(page) }
  return `<title>${title}</title>
<meta name="description" content="${description}" />
<link rel="canonical" href="${url}" />
<meta property="og:type" content="${page.path === '/' ? 'profile' : 'website'}" />
<meta property="og:site_name" content="Kymani Jarrett" />
<meta property="og:url" content="${url}" />
<meta property="og:title" content="${shared}" />
<meta property="og:description" content="${description}" />
<meta property="og:image" content="${IMAGE}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="Kymani Jarrett, software engineer" />
<meta name="twitter:card" content="summary_large_image" />
<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
}

export const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${urlOf(p.path)}</loc></url>`).join('\n')}
</urlset>
`

export const llmsTxt = `# Kymani Jarrett

> ${pages[0].description}

${pages.map((p) => `- [${p.title}](${urlOf(p.path)}): ${p.description}`).join('\n')}
`
