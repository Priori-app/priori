export function publicSupabaseConfig(
  rawUrl?: string,
  publishable?: string,
  legacy?: string,
) {
  const key = publishable?.trim() || legacy?.trim()
  if (!rawUrl?.trim() || !key) return null
  try {
    const url = new URL(rawUrl.trim())
    const loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
    if (
      (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== '/'
    )
      return null
    if (/^sb_publishable_[\w-]+$/.test(key))
      return { url: url.origin, key, loopback }
    const pieces = key.split('.')
    if (pieces.length !== 3 || pieces.some((piece) => !piece)) return null
    const body = JSON.parse(
      atob(pieces[1].replace(/-/g, '+').replace(/_/g, '/')),
    )
    return body.role === 'anon' ? { url: url.origin, key, loopback } : null
  } catch {
    return null
  }
}
export function safeCallbackLocation(address: string) {
  const url = new URL(address)
  for (const field of [
    'code',
    'error',
    'error_code',
    'error_description',
    'access_token',
    'refresh_token',
    'provider_token',
    'provider_refresh_token',
  ])
    url.searchParams.delete(field)
  if (url.hash && !url.hash.startsWith('#/')) url.hash = ''
  return url
}
