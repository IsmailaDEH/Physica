const canvas = document.querySelector<HTMLCanvasElement>('#surface')!
const button = document.getElementById('motion')!
const motion = matchMedia('(prefers-reduced-motion: reduce)')
let playing = !motion.matches,
  visible = false,
  rendered = false
function onFrame() {
  rendered = true
  sync()
}

let worker: Worker | undefined
let lastFrame = ''
let width = 0,
  height = 0
function draw() {
  if (!visible || !width || !height) return
  const dark = document.documentElement.classList.contains('dark')
  const key = [width, height, dark].join(':')
  if (lastFrame === key) return
  lastFrame = key
  if (!canvas.transferControlToOffscreen) {
    import('./mesh').then((m) => {
      canvas.width = width
      canvas.height = height
      m.draw(canvas, dark)
      onFrame()
    })
    return
  }
  if (!worker) {
    worker = new Worker(new URL('./mesh-worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = onFrame
    const surface = canvas.transferControlToOffscreen()
    worker.postMessage({ canvas: surface, width, height, dark }, [surface])
  } else {
    worker.postMessage({ width, height, dark })
  }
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
  if (playing && visible && rendered) tween.play()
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
new ResizeObserver(([entry]) => {
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  width = Math.round(entry.contentRect.width * ratio)
  height = Math.round(entry.contentRect.height * ratio)
  draw()
}).observe(canvas)
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting
  if (visible) draw()
  sync()
}).observe(canvas)
window.addEventListener('themechange', draw)
sync()
