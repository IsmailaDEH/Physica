const canvas = document.querySelector<HTMLCanvasElement>('#surface')!
const ctx = canvas.getContext('2d')!
const button = document.getElementById('motion')!
const motion = matchMedia('(prefers-reduced-motion: reduce)')
let playing = !motion.matches,
  visible = true

let worker: Worker | undefined
function draw() {
  const dark = document.documentElement.classList.contains('dark')
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  const width = Math.round(canvas.clientWidth * ratio),
    height = Math.round(canvas.clientHeight * ratio)
  if (!width || !height) return
  if (typeof OffscreenCanvas === 'undefined') {
    import('./mesh').then((m) => {
      canvas.width = width
      canvas.height = height
      m.draw(canvas, dark)
    })
    return
  }
  worker ??= new Worker(new URL('./mesh-worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = ({ data }) => {
    canvas.width = data.width
    canvas.height = data.height
    ctx.drawImage(data, 0, 0)
    data.close()
  }
  worker.postMessage({ width, height, dark })
}
// Keep continuous motion on the compositor, even during a Python computation.
const tween = canvas.animate(
  [
    { transform: 'translate3d(0,0,0)' },
    { transform: 'translate3d(-1.1%,-1.6%,0) scaleX(1.027) skewX(1.1deg)' },
  ],
  { duration: 5000, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' },
)
function sync() {
  if (playing && visible) tween.play()
  else tween.pause()
  button.classList.toggle('paused', !playing)
  button.setAttribute('aria-label', playing ? 'Suspendre l’animation' : 'Animer l’onde')
}
button.onclick = () => {
  playing = !playing
  sync()
}
motion.onchange = () => {
  playing = !motion.matches
  sync()
}
new ResizeObserver(draw).observe(canvas)
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting
  sync()
}).observe(canvas)
window.addEventListener('themechange', draw)
sync()
