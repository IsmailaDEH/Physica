import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const target = new URL(process.env.URL || 'https://ismailadeh.github.io/Physica/')
const count = Number(process.env.RUNS || 3)
if (!Number.isSafeInteger(count) || count < 1) throw new Error('RUNS doit être un entier positif.')
const out = resolve(process.env.REPORTS || 'reports/lighthouse')
mkdirSync(out, { recursive: true })
const cli = fileURLToPath(new URL('../node_modules/lighthouse/cli/index.js', import.meta.url))
const chrome = '/usr/bin/chromium'
if (existsSync(chrome)) process.env.CHROME_PATH ??= chrome

const results = []
const required = ['performance', 'accessibility', 'best-practices', 'seo', 'agentic-browsing']
for (const device of ['mobile', 'desktop']) {
  // Each CLI invocation starts a fresh browser, with standard Lighthouse throttling.
  const tests = []
  for (let i = 1; i <= count; i++) {
    const prefix = resolve(out, device + '-' + i)
    const run = spawnSync(
      process.execPath,
      [
        cli,
        target.href,
        ...(device === 'desktop' ? ['--preset=desktop'] : []),
        '--chrome-flags=--headless ' + (process.env.CHROME_FLAGS || ''),
        '--quiet',
        '--output=html',
        '--output=json',
        '--output-path=' + prefix,
      ],
      { stdio: 'inherit' },
    )
    if (run.error || run.status !== 0)
      throw run.error || new Error('Échec de Lighthouse (' + run.status + ')')
    const report = JSON.parse(readFileSync(prefix + '.report.json', 'utf8'))
    if (
      report.runtimeError ||
      report.finalDisplayedUrl !== target.href ||
      report.audits['http-status-code'].score !== 1 ||
      report.configSettings.formFactor !== device ||
      report.configSettings.throttlingMethod !== 'simulate' ||
      report.configSettings.disableStorageReset !== false ||
      required.some((id) => !Number.isFinite(report.categories[id]?.score))
    )
      throw new Error('Rapport invalide ou redirection pour ' + target.href)
    const scores = Object.fromEntries(
      Object.entries(report.categories).map(([id, cat]) => [id, Math.round(cat.score * 100)]),
    )
    const {
      largestContentfulPaint: lcp,
      totalBlockingTime: tbt,
      cumulativeLayoutShift: cls,
    } = report.audits.metrics.details.items[0]
    tests.push({
      i,
      date: report.fetchTime,
      version: report.lighthouseVersion,
      browser: report.environment.hostUserAgent,
      scores,
      lcp,
      tbt,
      cls,
    })
    for (const [id, score] of Object.entries(scores)) {
      if (score <= 95) {
        console.error(`${device} · passage ${i} · ${id} = ${score}/100 · seuil manqué`)
        process.exitCode = 1
      }
    }
    console.log(device, i, scores, { lcp, tbt, cls })
  }
  const minimum = Object.fromEntries(
    Object.keys(tests[0].scores).map((id) => [id, Math.min(...tests.map((t) => t.scores[id]))]),
  )
  console.log('Minimums', device, minimum)
  results.push({ device, minimum, tests })
}
writeFileSync(
  resolve(out, 'scores.json'),
  JSON.stringify({ url: target.href, revision: process.env.GITHUB_SHA, results }, null, 2) + '\n',
)
if (process.env.GITHUB_STEP_SUMMARY) {
  const columns = Object.keys(results[0].minimum)
  const lines = [
    '### ' + target.href,
    'Chaque passage doit dépasser 95 dans toutes les catégories. Le premier passage mobile ouvre la page en premier sur une machine distincte pour chaque URL.',
    '',
    '| Profil | Essai | ' + columns.join(' | ') + ' | LCP (ms) | TBT (ms) | CLS |',
    '|' + ' --- |'.repeat(columns.length + 5),
    ...results.flatMap(({ device, tests }) =>
      tests.map(
        ({ i, scores, lcp, tbt, cls }) =>
          '| ' +
          [device, i, ...columns.map((c) => scores[c]), lcp, tbt, cls.toFixed(3)].join(' | ') +
          ' |',
      ),
    ),
    '',
  ]
  writeFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n'), { flag: 'a' })
}
