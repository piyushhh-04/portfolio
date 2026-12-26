const PAGE = 'https://github.com/users/piyushhh-04/contributions'

export function parse(html: string) {
  const counts = new Map(
    [...html.matchAll(/<tool-tip[^>]*\sfor="([^"]+)"[^>]*>\s*([\d,]+) contributions? on/g)].map(
      ([, id, n]) => [id, Number(n.replace(/,/g, ''))],
    ),
  )
  return [...html.matchAll(/<td[^>]*ContributionCalendar-day[^>]*>/g)]
    .map(([td]) => {
      const get = (name: string) => td.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1] ?? ''
      return {
        date: get('data-date'),
        level: Number(get('data-level')),
        count: counts.get(get('id')) ?? 0,
      }
    })
    .filter((day) => day.date)
    .sort((a, b) => a.date.localeCompare(b.date))
}

export default {
  async fetch(request: Request, env: { ASSETS: { fetch: typeof fetch } }) {
    if (new URL(request.url).pathname !== '/api/contributions') return env.ASSETS.fetch(request)
    const res = await fetch(PAGE, {
      headers: { 'user-agent': 'portfolio' },
      signal: AbortSignal.timeout(7000),
    }).catch(() => null)
    const html = res?.ok ? await res.text() : ''
    const contributions = parse(html)
    const total = html.match(/([\d,]+)\s+contributions?\s+in the last year/i)?.[1]
    if (
      total &&
      Number(total.replace(/,/g, '')) !== contributions.reduce((sum, day) => sum + day.count, 0)
    )
      return new Response('Incomplete GitHub data', { status: 502 })
    if (!contributions.length) return new Response('GitHub unavailable', { status: 502 })
    return Response.json(
      { contributions },
      { headers: { 'cache-control': 'public, max-age=3600' } },
    )
  },
}
