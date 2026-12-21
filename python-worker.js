importScripts('runtime/pyodide.js')
const runtime = loadPyodide({ indexURL: new URL('./runtime/', self.location).href })
onmessage = async ({ data: code }) => {
  try {
    const py = await runtime
    const libs = ['numpy', 'matplotlib', 'pandas', 'scipy', 'sympy', 'sqlite3'].filter((p) =>
      new RegExp('(?:from|import|,)\\s*' + p + '\\b').test(code),
    )
    await py.loadPackage(libs, { messageCallback: () => {} })
    py.setStdout({ batched: (text) => postMessage({ text }) })
    py.setStderr({
      batched: (text) => {
        if (!text.includes('building the font cache')) postMessage({ text })
      },
    })
    if (libs.includes('matplotlib'))
      py.runPython(
        'import matplotlib;matplotlib.use("Agg");import matplotlib.pyplot as plt;plt.close("all");plt.show=lambda *a,**k:None',
      )
    const ns = py.toPy({ __name__: '__main__' })
    try {
      await py.runPythonAsync(code, { globals: ns })
    } finally {
      ns.destroy()
    }
    if (libs.includes('matplotlib')) {
      const imgs = py.runPython(`
import base64, io
def capture(n):
 buf=io.BytesIO()
 plt.figure(n).savefig(buf,format="png",bbox_inches="tight")
 return base64.b64encode(buf.getvalue()).decode()
[capture(n) for n in plt.get_fignums()]`)
      postMessage({ images: imgs.toJs() })
      imgs.destroy()
    }
  } catch (e) {
    postMessage({ text: e.message })
  }
  postMessage({ done: true })
}
