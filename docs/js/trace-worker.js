// Traces pictures off the main thread, so the page stays responsive.
import { extractPalette, traceImage } from './trace-core.js'

self.onmessage = event => {
  const { id, image, options } = event.data
  try {
    const result = traceImage(image, options)
    const palette = extractPalette(image, 6)
    self.postMessage({ id, ok: true, result, palette })
  } catch (error) {
    self.postMessage({ id, ok: false, error: String(error?.message ?? error) })
  }
}
