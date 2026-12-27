import { describe, expect, it } from 'vitest'
import { caseStudies } from '@/data/caseStudies'
import { pages } from '@/data/pages'
import { projects } from '@/data/projects'
import { spherePlace } from '@/lib/casePath'

describe('the case studies', () => {
  it.each(projects)('$title has a page, a story, and only its own technologies', (project) => {
    expect(pages.map((p) => p.path)).toContain(project.caseStudy)
    const used = caseStudies[project.id].flatMap((s) => s.uses)
    expect(project.stack).toEqual(expect.arrayContaining(used))
  })
})

describe("the sphere's path", () => {
  const stops = [
    { y: 400, side: 1 },
    { y: 1400, side: -1 },
    { y: 2400, side: 1 },
  ]

  it('waits beside each section and before and after the last ones', () => {
    for (const [centre, side] of [
      [0, 1],
      [400, 1],
      [1400, -1],
      [2400, 1],
      [9000, 1],
    ])
      expect(spherePlace(centre, stops)).toMatchObject({ side, scale: 1 })
  })

  it('crosses halfway between them without jumping', () => {
    expect(spherePlace(900, stops).side).toBeCloseTo(0)
    expect(spherePlace(1900, stops).side).toBeCloseTo(0)
    for (let y = 0; y < 2600; y += 5) {
      const step = spherePlace(y + 5, stops).side - spherePlace(y, stops).side
      expect(Math.abs(step)).toBeLessThan(0.05)
    }
  })
})
