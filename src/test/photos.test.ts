import { existsSync } from 'node:fs'
import { expect, it } from 'vitest'
import { photo, PHOTOS } from '@/components/leadership/photos'

it('has a file for every size the browser may pick', () => {
  const files = Object.keys(PHOTOS).flatMap((name) =>
    photo(name)
      .srcSet!.split(', ')
      .map((entry) => entry.split(' ')[0])
  )
  expect(files.length).toBeGreaterThan(Object.keys(PHOTOS).length)
  expect(files.filter((file) => !existsSync(`public${file}`))).toEqual([])
})
