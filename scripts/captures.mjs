import { chromium } from 'playwright'
import { mkdirSync, existsSync, readdirSync } from 'node:fs'
const root = process.env.URL || 'http://localhost:4321/'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--no-sandbox'],
})
mkdirSync('public/captures', { recursive: true })
const context = await browser.newContext({
  viewport: { width: 1440, height: 910 },
  reducedMotion: 'reduce',
})
const page = await context.newPage()
page.setDefaultTimeout(60000)
await page.goto(root)
await page.waitForSelector('#offline:has-text("Disponible")')
const py = await page.context().newPage()
await py.goto(root + 'laboratoire/#python')
await py.waitForSelector('.monaco-editor')
const errors = []
for (const file of readdirSync('dist/cours')) {
  const id = file.split('.')[0],
    path = 'public/captures/' + id + '.png'
  if (process.env.SKIP && existsSync(path)) continue
  await page.goto(root + 'cours/' + id + '/')
  const example = page.locator('.example')
  if (await page.locator('#demo[href$="#python"]').count()) {
    const code = await example.locator('code').textContent()
    await py.evaluate((code) => window.monaco.editor.getModels()[0].setValue(code), code)
    await py.locator('#run').click()
    await py.waitForFunction(() => document.querySelector('#run').innerText.includes('Exécuter'))
    const out = await py.locator('#result').textContent()
    if (/Error|Traceback|Impossible/.test(out)) {
      errors.push(id)
      console.log(id, out.slice(-250))
      continue
    }
    await py.evaluate(
      () =>
        (document.querySelector('.output').style.cssText =
          'height:auto;align-self:start;overflow:visible'),
    )
    await py.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
    await py.locator('.output').screenshot({ path })
  } else {
    await page.addStyleTag({
      content: '.example pre{white-space:pre-wrap!important;overflow-wrap:anywhere;}',
    })
    await page.evaluate(() => document.fonts.ready)
    await example.screenshot({ path })
  }
}
await browser.close()
if (errors.length) throw Error(errors.join(','))
