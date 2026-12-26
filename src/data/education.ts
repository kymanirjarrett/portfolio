export interface Degree {
  name: string
  track?: string
}

export interface Education {
  school: string
  url: string
  /** The school's logo, in public/. */
  logo: string
  /** Paper colour of its postcard. */
  tint: string
  /** The postcard's message: one line, not a resume. */
  line: string
  degrees: Degree[]
  graduation: string
  gpa: string
  /** Semesters on the Dean's List, oldest first. */
  deansList: string[]
  honors: string
}

export const education: Education = {
  school: 'University of Cincinnati',
  url: 'https://www.uc.edu',
  logo: '/logos/uc.png',
  tint: '#FCEFCB',
  line: 'Two majors, and real impact through leading student organizations in tutoring and career readiness.',
  degrees: [
    { name: 'B.Sc. in Information Technology', track: 'Software Application Development' },
    { name: 'B.Sc. in Cybersecurity' },
  ],
  graduation: 'May 2028',
  gpa: '3.7',
  deansList: ['Fall 2024', 'Summer 2025', 'Spring 2026', 'Fall 2026'],
  honors: 'University Honors Program',
}
