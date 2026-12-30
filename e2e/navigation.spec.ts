import { test, expect } from '@playwright/test'

const navRoutes = [
  { label: 'Projects', path: '/projects', heading: "Things I've built" },
  { label: 'Experience', path: '/experience', heading: 'Experience' },
  { label: 'Leadership', path: '/leadership', heading: 'Outside of code' },
]

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
})

for (const route of navRoutes) {
  test(`${route.label} nav link resolves`, async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: route.label })
      .click()
    await expect(page).toHaveURL(new RegExp(`${route.path}$`))
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(route.heading)
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  })
}

test('logo links home', async ({ page }) => {
  await page.goto('/projects', { waitUntil: 'networkidle' })
  await expect(page.locator('body')).toBeFocused()
  await page.getByRole('link', { name: 'Kymani Jarrett, home' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("Hey, I'm Kymani Jarrett")
})

test('nav lists Experience, Projects, Leadership in order', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  const pageLinks = page
    .getByRole('navigation', { name: 'Main' })
    .locator('ul')
    .first()
    .getByRole('link')
  await expect(pageLinks).toHaveText(['Experience', 'Projects', 'Leadership'])
})

test('has no resume and no contact nav link', async ({ page }) => {
  for (const path of ['/', '/experience', '/projects']) {
    await page.goto(path, { waitUntil: 'networkidle' })
    await expect(page.getByText(/view resume/i)).toHaveCount(0)
    const nav = page.getByRole('navigation', { name: 'Main' })
    await expect(nav.getByRole('link', { name: 'Contact' })).toHaveCount(0)
  }
  const resume = await page.request.get('/resume.pdf')
  expect(resume.headers()['content-type'] ?? '').not.toContain('pdf')
})

test('command menu navigates by keyboard', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.keyboard.press('ControlOrMeta+k')
  const dialog = page.getByRole('dialog', { name: 'Command menu' })
  await expect(dialog).toBeVisible()
  await page.keyboard.type('experience')
  await page.keyboard.press('Enter')
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL(/\/experience$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
})

test('nav holds the contact icons, and the homepage does not repeat them', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  const nav = page.getByRole('navigation', { name: 'Main' })
  await expect(nav.getByRole('link', { name: 'Email' })).toHaveAttribute(
    'href',
    'mailto:jarretkr@mail.uc.edu'
  )
  await expect(nav.getByRole('link', { name: 'GitHub' })).toBeVisible()
  await expect(nav.getByRole('link', { name: 'LinkedIn' })).toBeVisible()
  await expect(page.getByRole('main').getByRole('link', { name: 'GitHub' })).toHaveCount(0)
})

test('experience spiral opens a stop when its name is clicked', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/experience', { waitUntil: 'networkidle' })
  const card = page.getByRole('article', { name: 'UC IT Solutions Center' })
  await expect(card).toHaveCSS('opacity', '0')
  await page.getByRole('button', { name: 'UC IT Solutions Center' }).focus()
  await page.keyboard.press('Enter')
  await expect(card).toHaveCSS('opacity', '1')
  await expect(card.getByText(/Built the referral platform/)).toBeInViewport()
})

test('experience spiral keeps going after the last role, and scrolls straight back', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/experience', { waitUntil: 'networkidle' })
  const found = page.getByTestId('found-card')
  const last = page.getByRole('article', { name: 'Toyz Electronics' })
  await page.getByRole('button', { name: 'Toyz Electronics' }).focus()
  await page.keyboard.press('Enter')
  await expect(last).toHaveCSS('opacity', '1')

  // Far more scrolling than the page is tall past this point.
  await page.mouse.move(700, 450)
  const lines = new Set<string>()
  await expect
    .poll(
      async () => {
        await page.mouse.wheel(0, 700)
        if (Number(await found.evaluate((el) => el.style.opacity)) > 0)
          lines.add(await found.innerText())
        return lines.size
      },
      { timeout: 20_000, intervals: [100] }
    )
    .toBeGreaterThan(1)
  await expect(last).toHaveCSS('opacity', '0')

  // Turning back leads straight to the last role, without another found card opening.
  await page.evaluate(() => {
    const opacity = (el: Element | null) => Number((el as HTMLElement).style.opacity)
    const joke = document.querySelector('[data-testid="found-card"]')
    const role = document.querySelector('[aria-labelledby="stop-toyz"]')
    let shut = false
    const from = window.scrollY
    const watch = () => {
      if (opacity(role) > 0) return
      if (window.scrollY < from) {
        if (opacity(joke) === 0) shut = true
        else if (shut) document.body.dataset.jokeReopened = 'true'
      }
      requestAnimationFrame(watch)
    }
    watch()
  })
  await page.mouse.wheel(0, -900 * 1.9)
  await expect(last).toHaveCSS('opacity', '1')
  await expect(page.locator('body')).not.toHaveAttribute('data-joke-reopened')
})

test('the projects ribbon moves with the arrow keys, and Enter opens the card in front', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/projects', { waitUntil: 'networkidle' })
  await expect(page.locator('[data-testid="project-ribbon"][data-ready]')).toBeVisible()
  for (const [keys, name] of [
    [['ArrowRight'], 'Clausify'],
    [['ArrowDown', 'ArrowDown', 'ArrowUp'], 'Waypoint'],
    // The ribbon is a circle.
    [['ArrowLeft', 'ArrowLeft', 'ArrowLeft'], 'Bearcat Buddies'],
  ] as const) {
    for (const key of keys) await page.keyboard.press(key)
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.evaluate(() => (document.activeElement as HTMLElement).blur())
  }
})

test('a card opens into its project, and closes back onto the ribbon', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/projects', { waitUntil: 'networkidle' })
  await expect(page.locator('[data-testid="project-ribbon"][data-ready]')).toBeVisible()
  // Let the ribbon settle before aiming at a card.
  await page.waitForTimeout(2500)
  await page.mouse.click(720, 450)
  const sheet = page.getByRole('dialog', { name: 'Vigil' })
  await expect(sheet).toBeVisible({ timeout: 15_000 })
  await expect(page).toHaveURL(/\/projects\/vigil$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  await expect(sheet.getByRole('link', { name: 'Source Code' })).toHaveAttribute(
    'href',
    'https://github.com/kymanirjarrett/vigil'
  )

  // The wheel moves the pictures, and they never run out.
  const column = sheet.locator('ul').last()
  // The card has landed and handed over to the sheet.
  await expect(page.locator('[data-in-flight]')).toHaveCount(0)
  const place = () => column.evaluate((el) => getComputedStyle(el).transform)
  await page.waitForTimeout(1500)
  const before = await place()
  await page.mouse.move(900, 400)
  await page.mouse.wheel(0, 300)
  await expect.poll(place).not.toBe(before)

  // The neighbour at the edge, and the arrow keys, step without closing.
  await page.mouse.click(1425, 450)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Clausify')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Waypoint')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page).toHaveURL(/\/projects$/)

  // Back and forward work too.
  await page.goForward()
  await expect(page.getByRole('dialog', { name: 'Waypoint' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('a project without links shows none', async ({ page }) => {
  await page.goto('/projects/bearcat-buddies')
  const sheet = page.getByRole('dialog', { name: 'Bearcat Buddies' })
  await expect(sheet).toBeVisible()
  await expect(sheet.getByRole('link')).toHaveCount(0)
  // Under reduced motion it closes to the list, at the project it came from.
  await sheet.getByRole('button', { name: 'Close project' }).click()
  await expect(page.getByRole('article')).toHaveCount(5)
  await expect(page.locator('[data-opens="bearcat-buddies"]')).toBeFocused()
})

test('a page plays out before the next one arrives', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/projects', { waitUntil: 'networkidle' })
  await page.mouse.wheel(0, 600)
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Leadership' })
    .click()
  await expect(page.locator('[inert] h1')).toHaveText("Things I've built")
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Outside of code')
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
})

for (const path of ['/', '/experience', '/projects', '/projects/vigil', '/leadership']) {
  test(`${path} is readable without JavaScript and hydrates cleanly`, async ({ page }) => {
    const html = await (await page.request.get(path)).text()
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1)

    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    await page.goto(path, { waitUntil: 'networkidle' })
    expect(errors).toEqual([])
    expect(html).toContain(`<title>${await page.title()}</title>`)
  })
}

test('projects sit in place under reduced motion', async ({ page }) => {
  await page.goto('/projects', { waitUntil: 'networkidle' })
  await expect(page.getByRole('article')).toHaveCount(5)
  for (const row of await page.getByRole('article').all())
    await expect(row).toHaveCSS('transform', 'none')
})

test('project pictures come back when the window gets too small for the ribbon', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/projects/vigil', { waitUntil: 'networkidle' })
  const picture = page.getByRole('dialog').getByRole('img').first()
  // The ribbon draws the pictures itself, so the page's own are hidden.
  await expect(picture).toHaveCSS('opacity', '0', { timeout: 15_000 })
  await page.setViewportSize({ width: 900, height: 800 })
  await expect(picture).toHaveCSS('opacity', '1')
})

for (const { file, path, shows } of [
  { file: 'HomeScene', path: '/', shows: 'img[src="/palm-poster.webp"]' },
  { file: 'RibbonScene', path: '/projects', shows: 'article' },
  { file: 'SpiralScene', path: '/experience', shows: 'article' },
  { file: 'LeadershipPage', path: '/leadership', shows: 'a[href=""]' },
]) {
  test(`${path} still shows something when ${file} fails to load`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.route(`**/assets/${file}-*.js`, (route) => route.abort())
    // React reports the failure. Until then the prerendered page is still up.
    const failed = page.waitForEvent('console', (m) => m.text().includes('dynamically imported'))
    await page.goto(path)
    await failed
    await page.waitForTimeout(300)
    await expect(page.locator(shows).first()).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  })
}

test('leadership photos further down load after the first screen, without scrolling', async ({
  page,
}) => {
  // Hold back one photo of the first screen. The rest of the page must wait for it.
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/leadership/kymani*', async (route) => {
    await held
    await route.continue()
  })
  const photos = new Set<string>()
  page.on('request', (r) => r.url().includes('/leadership/') && photos.add(r.url()))
  const late = () => [...photos].filter((url) => /ubsa-night|flyer/.test(url)).length
  await page.goto('/leadership', { waitUntil: 'commit' })
  await expect.poll(() => photos.size).toBeGreaterThan(3)
  await page.waitForTimeout(1000)
  expect(late()).toBe(0)
  release()
  await expect.poll(late).toBe(5)
})

test('leaving the leadership page stops its photos from loading', async ({ page }) => {
  const photos = new Set<string>()
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/leadership/ubsa-night*', async (route) => {
    await held
    await route.continue()
  })
  page.on('request', (r) => r.url().includes('/leadership/') && photos.add(r.url()))
  await page.goto('/leadership')
  const asked = (name: string) => [...photos].some((url) => url.includes(name))
  await expect.poll(() => asked('ubsa-night')).toBe(true)
  // One at a time: nothing after the photo that is still on its way.
  await page.waitForTimeout(500)
  expect(asked('flyer')).toBe(false)
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Experience' })
    .click()
  await expect(page).toHaveURL(/experience/)
  await page.waitForTimeout(700)
  release()
  await page.waitForTimeout(500)
  expect(asked('flyer')).toBe(false)
})

test('keys meant for something else leave the open project alone', async ({ page }) => {
  await page.goto('/projects/vigil', { waitUntil: 'networkidle' })
  const title = page.getByRole('heading', { level: 1 })
  await expect(page.locator('#root > header')).toHaveAttribute('inert')
  // Alt+Right is the browser's own "forward".
  await page.keyboard.press('Alt+ArrowRight')
  await expect(title).toHaveText('Vigil')
  await page.keyboard.press('ControlOrMeta+k')
  await expect(page.getByRole('dialog', { name: 'Command menu' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Command menu' })).toBeHidden()
  await expect(page.getByRole('dialog', { name: 'Vigil' })).toBeVisible()
})

test('everything on the leadership page arrives by the time it is scrolled to', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/leadership', { waitUntil: 'networkidle' })
  const jump = (selector: string, block: ScrollLogicalPosition) =>
    page.locator(selector).evaluate((el, block) => el.scrollIntoView({ block }), block)
  const each = (selector: string, name: string) =>
    page
      .locator(selector)
      .evaluateAll(
        (els, name) => [
          ...new Set(els.map((el) => (el as HTMLElement).style.getPropertyValue(name))),
        ],
        name
      )

  await expect(page.locator('html')).not.toHaveAttribute('data-nav-light')
  await jump('[data-words]', 'start')
  await expect.poll(() => each('[data-words] > span', 'opacity')).toEqual(['1'])
  await jump('[data-windows]', 'start')
  await expect.poll(() => each('[data-windows] > i', '--on')).toEqual(['1'])
  await jump('dl:has([data-count])', 'center')
  await expect(page.locator('[data-count]')).toHaveText(['20+', '10+', '30+'])
  await jump('[data-deep]', 'start')
  await expect(page.locator('html')).toHaveAttribute('data-nav-light')
  await jump('[data-pile]', 'end')
  await expect.poll(() => each('[data-flyer]', '--in')).toEqual(['1'])
  for (const flyer of await page.locator('[data-flyer]').all()) await expect(flyer).toBeInViewport()
})
