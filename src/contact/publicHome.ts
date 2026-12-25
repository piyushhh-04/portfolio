// Only the configured canonical address or an explicitly approved production host can be shared.
export function publicHome(
  configured: string,
  base: string,
  documentUrl: string,
  publicHost: string,
) {
  try {
    const url = configured.trim() ? new URL(configured.trim()) : new URL(base, documentUrl)
    if (!configured.trim() && url.host !== publicHost.trim().toLowerCase()) return null
    const host = url.hostname.replace(/\.$/, '')
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      !host.includes('.') ||
      host.includes(':') ||
      /^\d+[.\d]*$/.test(host) ||
      /(?:^|\.)(?:local|localhost|internal|lan|home|arpa)$/.test(host)
    )
      return null
    url.hash = ''
    url.search = ''
    return url.href
  } catch {
    return null
  }
}
