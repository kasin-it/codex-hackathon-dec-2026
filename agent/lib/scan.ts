export async function scan(scheduled=false) {
  // The Eve bundle moves PDF.js into a generated directory. Import its Node
  // worker explicitly so setup does not look for a missing sibling at runtime.
  if (process.env.WATERFLOW_DEMO !== '1') {
    await import('pdfjs-dist/legacy/build/pdf.worker.mjs')
  }
  const { agentAction } = await import('../../src/service.ts')
  return agentAction('scan', {}, scheduled)
}
