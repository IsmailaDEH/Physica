import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
const root = process.env.URL || 'http://localhost:4321/'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--no-sandbox'],
})
try {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  page.setDefaultTimeout(30000)
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) console.log(m.text().slice(0, 200))
  })
  page.on('response', (r) => {
    if (r.status() >= 400) console.log(r.url(), r.status())
  })
  page.on('requestfailed', (r) => {
    if (r.failure().errorText !== 'net::ERR_ABORTED') errors.push(r.url() + ' ' + r.failure().errorText)
  })
  const $ = (s) => page.locator(s)
  const go = (path) => page.goto(root + path)
  await go('')
  await page.waitForSelector('#offline:has-text("Disponible")', { timeout: 90000 })
  await ctx.setOffline(true)
  await page.reload()
  console.log('Hors ligne')
  assert.equal(await $('.card').count(), 19)
  await $('#motion').click()
  await $('#motion').click()
  await $('.filter').click()
  await $('#categories button').nth(1).click()
  assert.equal(await $('.card:visible').count(), 4)
  await $('.views button').nth(1).click()
  await $('.rows .save').first().click()
  await $('#theme').click()
  await go('favoris/')
  await $('#saved-tracks .card').waitFor()
  assert.equal(await $('.card:visible').count(), 1)
  assert.ok(await $('html.dark').count())
  await page.keyboard.press('Control+k')
  await $('#find input').fill('diagonalisation')
  await $('#results a[href$="/cours/c3/"]').click()
  await page.waitForURL('**/cours/c3/')
  await $('details').last().click()
  await $('#quiz button[data-ok=true]').click()
  await $('#finish').click()
  assert.match(await $('#finish').textContent(), /terminée · Annuler/)
  await $('[data-fav="c3"]').click()
  await go('favoris/')
  await $('#saved-lessons .line.done').waitFor()
  assert.equal(await $('#saved-lessons .line').count(), 1)
  await $('#saved-lessons .save').click()
  await $('#saved-lessons .line').waitFor({ state: 'detached' })
  assert.equal(await $('#saved-tracks .card').count(), 1)
  await go('progression/')
  assert.equal(await $('progress[data-track="c"]').getAttribute('value'), '1')
  await go('cours/c3/')
  await $('#demo').click()
  await $('#editor textarea').waitFor()
  const original = await $('#editor textarea').inputValue()
  assert.match(original, /numpy/)
  await $('#editor textarea').fill(original + '\n# essai')
  await $('#monaco').click()
  await $('.monaco-editor').first().waitFor()
  assert.equal(await $('#monaco').getAttribute('aria-pressed'), 'true')
  await $('#monaco').click()
  assert.equal(await $('#editor > textarea').inputValue(), original + '\n# essai')
  await $('#monaco').click()
  await $('.monaco-editor').first().waitFor()
  console.log('Recherche, favoris, leçon, Monaco')
  await $('#run').click()
  await page.waitForFunction(
    () => document.querySelector('#run').innerText.includes('Exécuter'),
    null,
    { timeout: 60000 },
  )
  console.log(await $('#result').textContent())
  assert.match(await $('#result').textContent(), /-2\./)
  await $('#sample').click()
  await $('#run').click()
  await page.waitForFunction(
    () => document.querySelector('#run').innerText.includes('Exécuter'),
    null,
    { timeout: 60000 },
  )
  console.log(await $('#result').textContent())
  await $('#plots img').waitFor()
  assert.ok(
    await page.evaluate(
      () => !performance.getEntriesByType('resource').some((r) => /lab-(git|ising)\./.test(r.name)),
    ),
  )
  await $('[href="#git"]').click()
  for (const i of [0, 1, 2, 1, 3]) await $('#commands button').nth(i).click()
  assert.equal(await $('#tree circle').count(), 4)
  for (const i of [8, 9, 10, 11]) await $('#commands button').nth(i).click()
  assert.match(await $('#tree').textContent(), /secours/)
  await $('#resetgit').click()
  for (const i of [0, 1, 2, 1, 7]) await $('#commands button').nth(i).click()
  await $('#gitform input').fill('git switch essai')
  await $('#gitform button').click()
  await $('#commands button').nth(7).click()
  assert.equal(await $('#tree circle').count(), 4)
  await $('[href="#ising"]').click()
  await $('#resetspin').click()
  assert.match(await $('#values').textContent(), /Balayage 0 /)
  await $('#temp').fill('4')
  await $('#spin').click()
  await page.waitForTimeout(300)
  await $('#spin').click()
  assert.doesNotMatch(await $('#values').textContent(), /Balayage 0 /)
  console.log('Python, Git, Ising')
  for (const width of [375, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    for (const path of [
      '',
      'parcours/a/',
      'cours/a1/',
      'cours/c3/',
      'laboratoire/#ising',
      'progression/',
      'favoris/',
    ]) {
      await go(path)
      if (path === 'favoris/') await $('#saved-tracks .card').waitFor()
      if (path === 'laboratoire/#ising') await $('#ising-lab').waitFor()
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        path + ' ' + width,
      )
    }
  }
  assert.deepEqual(errors, [])
  console.log('Affichage validé')
} finally {
  await browser.close()
}
