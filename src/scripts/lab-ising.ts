const el = (id: string) => document.getElementById(id)!
const lattice = (el('lattice') as HTMLCanvasElement).getContext('2d')!
const chart = (el('chart') as HTMLCanvasElement).getContext('2d')!
const temp = el('temp') as HTMLInputElement
let timer: number | undefined,
  sweeps = 0
const n = 48,
  N = n * n,
  spins = new Int8Array(N),
  values: number[] = []
function paint(render = true) {
  let sum = 0
  spins.forEach((s, i) => {
    sum += s
    if (!render) return
    lattice.fillStyle = s === 1 ? '#3454d3' : '#f6b54d'
    lattice.fillRect((i % n) * 6, Math.floor(i / n) * 6, 6, 6)
  })
  const mag = Math.abs(sum / N)
  values.push(mag)
  if (values.length > 250) values.shift()
  if (!render) return
  chart.clearRect(0, 0, 520, 232)
  chart.font = '15px sans-serif'
  chart.fillStyle = getComputedStyle(el('chart')).color
  for (let i = 0; i < 5; i++) {
    const y = 18 + i * 47
    chart.fillText(String(1 - i * 0.25), 0, y + 4)
    chart.globalAlpha = 0.22
    chart.fillRect(40, y, 470, 1)
    chart.globalAlpha = 1
  }
  chart.strokeStyle = getComputedStyle(el('chart')).getPropertyValue('--blue')
  chart.lineWidth = 3
  chart.beginPath()
  values.forEach((v, i) => chart.lineTo(40 + 1.88 * i, 206 - 188 * v))
  chart.stroke()
  chart.fillText('Balayages', 244, 229)
  const start = Math.max(0, sweeps - 249)
  chart.fillText(String(start), 40, 229)
  chart.fillText(String(start + 249), 468, 229)
  el('values').textContent = 'Balayage ' + sweeps + ' · |m| = ' + mag.toFixed(3)
}
// Reproducible stream for comparing two temperature protocols.
let state = 42
function random() {
  state = (Math.imul(1664525, state) + 1013904223) >>> 0
  return state / 4294967296
}
function step(render = true) {
  const temperature = temp.valueAsNumber
  for (let k = 0; k < N; k++) {
    const i = Math.floor(random() * N),
      x = i % n
    const d =
      2 *
      spins[i] *
      (spins[(i + n) % N] +
        spins[(i + N - n) % N] +
        spins[x ? i - 1 : i + n - 1] +
        spins[x === n - 1 ? i - n + 1 : i + 1])
    if (d <= 0 || random() < Math.exp(-d / temperature)) spins[i] *= -1
  }
  sweeps++
  paint(render)
}
export function pause() {
  clearInterval(timer)
  timer = undefined
  el('spin').innerText = 'Démarrer'
}
el('spin').onclick = () => {
  if (timer) pause()
  else {
    timer = window.setInterval(step, 40)
    el('spin').innerText = 'Pause'
  }
}
function init() {
  pause()
  sweeps = 0
  values.length = 0
  state = (el('seed') as HTMLInputElement).valueAsNumber >>> 0
  if ((el('ordered') as HTMLInputElement).checked) spins.fill(1)
  else for (let i = 0; i < N; i++) spins[i] = random() < 0.5 ? 1 : -1
  paint()
}
el('resetspin').onclick = init
temp.oninput = () => (el('degrees').innerText = temp.value.replace('.', ','))
window.addEventListener('themechange', () => {
  values.pop()
  paint()
})
init()
for (let k = 1; k <= 140; k++) step(k === 140)
