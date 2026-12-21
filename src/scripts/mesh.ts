export function draw(canvas: HTMLCanvasElement | OffscreenCanvas, dark: boolean) {
  const c = canvas.getContext('2d')!
  const ink = dark ? '#cad9ff' : '#405dd0'
  c.setTransform(canvas.width / 760, 0, 0, canvas.height / 440, 0, 0)
  c.clearRect(0, 0, 760, 440)
  function line(x: number, y: number, a: number, b: number, color: string, w = 1) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(a, b)
    c.strokeStyle = color
    c.lineWidth = w
    c.stroke()
  }
  function dot(x: number, y: number, r: number, color: string) {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }
  const axis = dark ? '#a6c1ff99' : '#4866bf99'
  for (const [x, y] of [
    [86, 100],
    [263, 38],
    [655, 69],
    [592, 370],
    [190, 346],
    [722, 183],
    [463, 403],
  ]) {
    line(x - 4, y, x + 4, y, axis)
    line(x, y - 4, x, y + 4, axis)
  }
  for (let i = 1; i < 76; i++) {
    const x = (i * 241.73) % 750,
      y = ((i * i * 73.634) % 395) + 20
    dot(x, y, i % 6 === 0 ? 2.3 : 1.15, i % 6 === 0 ? '#eba32b' : ink + '66')
  }
  const center = 390
  const height = (x: number, z: number) => {
    const u = (x - center) / 145
    const r = Math.sqrt(u * u + 0.62 * z * z)
    return (
      184 * Math.cos(2.48 * r) * Math.exp(-0.46 * r * r) +
      35 * Math.sin(x * 0.021 + z * 1.3) * Math.min(1, r * 0.48)
    )
  }
  const project = (x: number, z: number) => 251 + 38 * z - 0.07 * (x - center) - height(x, z)
  const peak = project(center, 0)
  c.setLineDash([4, 5])
  line(center, peak, center, 373, axis)
  line(98, 276, 749, 192, axis)
  line(203, 405, 602, 82, axis)
  c.setLineDash([])
  c.fillStyle = dark ? '#eff4ff' : '#294699'
  c.font = 'italic 22px Georgia'
  c.fillText('ψ(x, t)', center + 24, peak + 1)
  c.fillText('x', 689, 122)
  c.fillText('t', 608, 83)
  const n = 128,
    m = 76
  const rows = []
  for (let j = 0; j <= m; j++) {
    const z = (j / m - 0.5) * 5.65
    const row = []
    for (let i = 0; i <= n; i++) {
      const x = 388 + (i / n - 0.5) * 856 - z * 38
      row.push([x, project(x, z)])
    }
    rows.push(row)
  }
  const grad = c.createLinearGradient(0, 40, 0, 440)
  ;(dark
    ? ['#5169da', '#405ad9', '#263b86', '#21316a']
    : ['#f5fbff', '#c6d6ff', '#99b1ff', '#ebf1ff']
  ).forEach((a, i) => grad.addColorStop(i / 3, a))
  c.lineJoin = 'round'
  for (let j = 1; j <= m; j++) {
    const row = rows[j],
      back = rows[j - 1]
    c.globalAlpha = 0.98
    c.beginPath()
    for (const [x, y] of row) c.lineTo(x, y)
    for (let i = n; i >= 0; i--) c.lineTo(back[i][0], back[i][1])
    c.closePath()
    c.fillStyle = grad
    c.fill()
    c.globalAlpha = 1
    c.beginPath()
    for (const [x, y] of row) c.lineTo(x, y)
    for (let i = 0; i <= n; i++) {
      c.moveTo(...(row[i] as [number, number]))
      c.lineTo(...(back[i] as [number, number]))
    }
    c.lineWidth = 0.9
    c.strokeStyle = dark ? '#829eff' : '#3656e1'
    c.stroke()
  }
  c.globalCompositeOperation = 'destination-in'
  const mask = c.createRadialGradient(397, 220, 145, 397, 220, 420)
  mask.addColorStop(0, '#000')
  mask.addColorStop(0.48, '#000d')
  mask.addColorStop(1, '#0000')
  c.fillStyle = mask
  c.fillRect(0, 0, 760, 440)
  const left = c.createLinearGradient(0, 0, 130, 0)
  left.addColorStop(0, '#0000')
  left.addColorStop(1, '#000')
  c.fillStyle = left
  c.fillRect(0, 0, 760, 440)
  c.globalCompositeOperation = 'source-over'
  for (const [x, y, r] of [
    [center, peak, 7.5],
    [586, project(586, 1.9), 5],
    [182, project(182, 1.9), 4],
  ]) {
    dot(x, y, r + 5, '#ffb12833')
    dot(x, y, r + 1.5, 'white')
    dot(x, y, r, '#efa528')
  }
}
