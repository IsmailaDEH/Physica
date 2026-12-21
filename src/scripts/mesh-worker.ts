import { draw } from './mesh'
onmessage = ({ data }) => {
  const canvas = new OffscreenCanvas(data.width, data.height)
  draw(canvas, data.dark)
  const image = canvas.transferToImageBitmap()
  self.postMessage(image, { transfer: [image] })
}
