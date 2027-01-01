export const keys = {
  theme: 'priori:theme',
  search: 'priori:search:v1',
  screening: 'priori:screening:v1',
  forest: 'priori:forest:v1',
}

export function readLocal(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') }
  catch { return null }
}

export function writeLocal(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch { return false }
}

export function download(content: BlobPart, filename: string, type: string) {
  downloadBlob(new Blob([content], { type }), filename)
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
