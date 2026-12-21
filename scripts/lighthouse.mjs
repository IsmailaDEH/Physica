import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const target = new URL(process.env.URL || 'https://ismailadeh.github.io/Physica/')
const count = Number(process.env.RUNS || 3)
if (!Number.isSafeInteger(count) || count < 1 || count % 2 !== 1)
  throw new Error('RUNS doit être un nombre impair positif.')
const out = resolve(process.env.REPORTS || 'reports/lighthouse')
mkdirSync(out, { recursive: true })
const cli = fileURLToPath(new URL('../node_modules/lighthouse/cli/index.js', import.meta.url))
const chrome = '/usr/bin/chromium'
if (existsSync(chrome)) process.env.CHROME_PATH ??= chrome

const results = []
const median = (data) => [...data].sort((a, b) => a - b)[Math.floor(data.length / 2)]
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
      report.configSettings.formFactor !== device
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
    tests.push({ i, date: report.fetchTime, version: report.lighthouseVersion, scores, lcp, tbt, cls })
    console.log(device, i, scores, { lcp, tbt, cls })
  }
  const scores = Object.fromEntries(
    Object.keys(tests[0].scores).map((id) => [id, median(tests.map((t) => t.scores[id]))]),
  )
  const metrics = Object.fromEntries(
    ['lcp', 'tbt', 'cls'].map((k) => [k, median(tests.map((t) => t[k]))]),
  )
  console.log('Médianes', device, scores, metrics)
  results.push({ device, scores, metrics, tests })
  if (Object.values(scores).some((x) => x <= 95)) process.exitCode = 1
}
writeFileSync(
  resolve(out, 'scores.json'),
  JSON.stringify({ url: target.href, results }, null, 2) + '\n',
)
if (process.env.GITHUB_STEP_SUMMARY) {
  const columns = Object.keys(results[0].scores)
  const lines = [
    '### ' + target.href,
    'Médianes de ' + count + ' exécutions par profil. Seuil exigé supérieur à 95.',
    '',
    '| Profil | ' + columns.join(' | ') + ' | LCP (ms) | TBT (ms) | CLS |',
    '|' + ' --- |'.repeat(columns.length + 4),
    ...results.map(
      ({ device, scores, metrics }) =>
        '| ' +
        [device, ...Object.values(scores), metrics.lcp, metrics.tbt, metrics.cls.toFixed(3)].join(
          ' | ',
        ) +
        ' |',
    ),
    '',
  ]
  writeFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n'), { flag: 'a' })
}
