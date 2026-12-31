import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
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

test('the homepage nav ends at the right edge of the page', async ({ page }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Main' })
  const [end, edge] = await Promise.all([
    nav.getByRole('button', { name: 'Open command menu' }).boundingBox(),
    nav.evaluate((el) => el.clientWidth - parseFloat(getComputedStyle(el).paddingRight)),
  ])
  expect(Math.abs(end!.x + end!.width - edge)).toBeLessThan(2)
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
    [['ArrowLeft', 'ArrowLeft', 'ArrowLeft'], 'Bearcat Buddies Automation'],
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
  const sheet = page.getByRole('dialog', { name: 'Bearcat Buddies Automation' })
  await expect(sheet).toBeVisible()
  await expect(sheet.getByRole('link')).toHaveCount(0)
  // Under reduced motion it closes to the list, at the project it came from.
  await sheet.getByRole('button', { name: 'Close project' }).click()
  await expect(page.getByRole('article')).toHaveCount(5)
  await expect(page.locator('[data-opens="bearcat-buddies"]')).toBeFocused()
})

test('the Subspot preview works, and keeps its arrow keys to itself', async ({ page }) => {
  await page.goto('/projects/subspot')
  const phone = page.getByRole('group', { name: 'Preview of the Subspot app' })
  const minute = phone.getByRole('slider', { name: 'Minute' })
  await expect(minute).toHaveAttribute('aria-valuetext', 'Minute 60. Brentford win 74%')
  await expect(phone.getByText('was 32% at kickoff')).toBeVisible()

  await minute.press('ArrowRight')
  await expect(minute).toHaveValue('61')
  await minute.press('End')
  await expect(minute).toHaveAttribute('aria-valuetext', 'Minute 90. Brentford win 100%')
  await minute.press('ArrowLeft')
  await expect(page).toHaveURL(/\/projects\/subspot$/)

  await phone.getByRole('button', { name: '0-1 down at 75' }).click()
  await expect(minute).toHaveAttribute('aria-valuetext', 'Minute 75. Arsenal win 86%')
  await phone.getByRole('button', { name: 'One goal more for Brentford' }).click()
  await expect(phone.getByRole('status')).toContainText('1-1, minute 75. Draw')

  await minute.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('every Subspot screen opens, and tabs can be pinned', async ({ page }) => {
  await page.goto('/projects/subspot')
  const phone = page.getByRole('group', { name: 'Preview of the Subspot app' })
  const tabs = phone.getByRole('navigation', { name: 'App tabs' })
  const title = phone.getByRole('heading', { level: 2 })

  // From a match to its what if, and the arrow keys still stay in the phone.
  await tabs.getByRole('button', { name: 'Matches' }).click()
  await phone.getByRole('button', { name: /^Liverpool/ }).click()
  await expect(title).toHaveText('LiverpoolSunderland')
  await phone.getByRole('button', { name: 'What if?' }).click()
  await expect(phone.getByRole('slider')).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/\/projects\/subspot$/)

  // One result changes the table, and a club opens from it.
  await tabs.getByRole('button', { name: 'Season' }).click()
  const arsenal = phone.getByRole('row', { name: /^Arsenal/ })
  await expect(arsenal).toContainText('67%−7')
  await phone.getByRole('button', { name: 'Reset' }).click()
  await expect(arsenal).toContainText('74%')
  await phone.getByRole('button', { name: 'Brentford', exact: true }).click()
  await expect(phone.getByText('5th', { exact: true })).toBeVisible()

  // Pin with the button, then by holding, which replaces the fourth.
  await tabs.getByRole('button', { name: 'More' }).click()
  await phone.getByRole('button', { name: 'Pin What if' }).click()
  await expect(tabs.getByRole('button')).toHaveText([
    'Home',
    'Matches',
    'Season',
    'What if',
    'More',
  ])
  await phone.getByRole('button', { name: 'Club', exact: true }).click({ delay: 700 })
  await expect(tabs.getByRole('button')).toHaveText(['Home', 'Matches', 'Season', 'Club', 'More'])
  await expect(title).toHaveText('More')

  // Your club, and dark.
  await phone.getByRole('button', { name: 'Settings', exact: true }).click()
  await phone.getByRole('combobox', { name: /Your club/ }).selectOption('Brentford')
  await phone.getByRole('button', { name: 'Dark' }).click()
  await tabs.getByRole('button', { name: 'Home' }).click()
  await expect(title).toHaveText('Brentford')
  await expect(phone.locator('.subspot')).toHaveCSS('background-color', 'rgb(13, 13, 13)')

  // The list beside the phone.
  await page.getByRole('button', { name: 'What if', exact: true }).click()
  await expect(phone.getByRole('slider')).toBeVisible()
})

test('the Subspot card lands on its phone, and flies back', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/projects/subspot', { waitUntil: 'networkidle' })
  await expect(page.locator('[data-testid="project-ribbon"][data-ready]')).toBeVisible()
  const phone = page.getByRole('group', { name: 'Preview of the Subspot app' })
  await expect(phone).toHaveCSS('opacity', '1')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  // It is now the middle card. Let the ribbon settle before aiming at it.
  await page.waitForTimeout(2500)
  await page.mouse.click(640, 360)
  await expect(phone).toHaveCSS('opacity', '1', { timeout: 15_000 })
  await expect(phone.getByRole('slider')).toBeVisible()
})

test('a small screen scrolls past the Subspot phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/projects/subspot')
  const phone = page.getByRole('group', { name: 'Preview of the Subspot app' })
  await phone.getByRole('slider').scrollIntoViewIfNeeded()
  const box = (await phone.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, 300)
  const top = async () => (await phone.boundingBox())!.y
  const before = await top()
  await page.mouse.wheel(0, -2000)
  await page.waitForTimeout(300)
  await page.mouse.wheel(0, -2000)
  await expect.poll(top).toBeGreaterThan(before)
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

for (const path of [
  '/',
  '/experience',
  '/projects',
  '/projects/vigil',
  '/projects/subspot',
  '/leadership',
]) {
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

test('leadership loads its opening photos before the ones further down', async ({ page }) => {
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/leadership/kymani.webp', async (route) => {
    await held
    await route.continue()
  })
  const asked: string[] = []
  page.on('request', (request) => asked.push(request.url()))
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Leadership' })
    .click()
  await expect.poll(() => asked.some((url) => url.endsWith('/ra-staff.webp'))).toBe(true)
  await page.waitForTimeout(500)
  expect(asked.some((url) => url.endsWith('/akwaaba.webp'))).toBe(false)
  release()
  await expect.poll(() => asked.some((url) => url.endsWith('/akwaaba.webp'))).toBe(true)
})

// Runs against its own server, because Playwright turns the browser's cache off when it intercepts.
test('a code file missed during a deploy is fetched again', async ({ page, baseURL }) => {
  let asked = 0
  const server = createServer(async (req, res) => {
    // Like Vercel, which sends this with every reply under /assets/, found or not.
    if (req.url!.startsWith('/assets/'))
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    if (req.url!.includes('/assets/HomeScene-') && !asked++) return res.writeHead(404).end()
    const file = await fetch(baseURL + req.url!)
    res.writeHead(file.status, { 'Content-Type': file.headers.get('content-type') ?? '' })
    res.end(Buffer.from(await file.arrayBuffer()))
  }).listen(0)
  try {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto(`http://localhost:${(server.address() as AddressInfo).port}/`)
    await expect(page.locator('main canvas')).toBeVisible({ timeout: 15_000 })
    // Missed, then fetched again. The reload finds it in the cache.
    expect(asked).toBe(2)
  } finally {
    server.closeAllConnections()
    server.close()
  }
})

test('leadership photos further down wait until they are needed', async ({ page }) => {
  const photos = new Set<string>()
  page.on('request', (r) => r.url().includes('/leadership/') && photos.add(r.url()))
  await page.goto('/leadership', { waitUntil: 'networkidle' })
  expect(photos.size).toBeGreaterThan(0)
  expect([...photos].filter((url) => /ubsa-night|flyer/.test(url))).toEqual([])
  expect(photos.size).toBeLessThan(12)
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
