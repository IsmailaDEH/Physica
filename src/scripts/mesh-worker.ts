import { draw } from './mesh'

// Keep ownership of the drawing buffer across resizes and colour changes.
let canvas: OffscreenCanvas
onmessage = ({ data }) => {
  canvas ??= data.canvas
  canvas.width = data.width
  canvas.height = data.height
  draw(canvas, data.dark)
  self.postMessage('ready')
}
