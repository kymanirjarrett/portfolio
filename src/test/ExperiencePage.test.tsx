import { existsSync } from 'node:fs'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import ExperiencePage from '@/pages/ExperiencePage'

vi.mock('@/hooks/useWebGL', () => ({ useWebGL: () => false }))

function renderPage() {
  return render(
    <MemoryRouter>
      <ExperiencePage />
    </MemoryRouter>
  )
}

describe('ExperiencePage', () => {
  it('lists education first, then roles from newest to oldest', () => {
    renderPage()
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(headings).toEqual([
      'University of Cincinnati',
      'The J.M. Smucker Company',
      'UC IT Solutions Center',
      'Toyz Electronics',
    ])
  })

  it('spells out both majors, the track, honors, graduation, GPA, and every Dean’s List semester', () => {
    renderPage()
    expect(screen.getByText('B.Sc. in Information Technology')).toBeInTheDocument()
    expect(screen.getByText('Software Application Development')).toBeInTheDocument()
    expect(screen.getByText('University Honors Program')).toBeInTheDocument()
    expect(screen.getByText('B.Sc. in Cybersecurity')).toBeInTheDocument()
    expect(screen.getByText('3.7 GPA, graduating May 2028')).toBeInTheDocument()
    for (const semester of ['Fall 2024', 'Summer 2025', 'Spring 2026', 'Fall 2026']) {
      expect(screen.getByText(semester)).toBeInTheDocument()
    }
    expect(screen.queryByText(/internship or co-op/i)).not.toBeInTheDocument()
  })

  it('falls back to a plain list with a logo per stop when there is no WebGL', () => {
    renderPage()
    expect(screen.queryByTestId('card-spiral')).not.toBeInTheDocument()
    const logos = screen.getAllByRole('article').map((a) => a.querySelector('img'))
    expect(logos).toHaveLength(4)
    for (const logo of logos) {
      expect(existsSync(`public${logo?.getAttribute('src')}`)).toBe(true)
    }
  })
})
