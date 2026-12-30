/**
 * Vercel sends the one-year cache header with "not found" replies too. A code file asked for
 * in the middle of a deploy can then stay missing in that browser long after it exists. This
 * downloads the page's code again, past the cache, and reloads once.
 */
export async function recover() {
  try {
    if (sessionStorage.getItem('recovered')) return
    const files = performance
      .getEntriesByType('resource')
      .map((entry) => entry.name)
      .filter((name) => name.startsWith(`${location.origin}/assets/`) && name.endsWith('.js'))
    await Promise.all([...new Set(files)].map((file) => fetch(file, { cache: 'reload' })))
    sessionStorage.setItem('recovered', '1')
    location.reload()
  } catch {
    // Offline, or storage is blocked: the page keeps what it already shows for a failed load.
  }
}
