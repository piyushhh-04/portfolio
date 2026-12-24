// Mount once at POST /api/contact on a trusted server. No mail provider is enabled here.
import { validate, body } from '../src/contact/message'
import { profile } from '../src/data/profile'
type Config = { origin: string; secret: string; from: string }
type Transport = (
  mail: { to: string; from: string; replyTo: string; subject: string; text: string },
  secret: string,
) => Promise<boolean>
export function createContact(config: Config, deliver: Transport) {
  const rates = new Map<string, { count: number; end: number }>()
  return async (request: Request, clientIp: string) => {
    const reply = (state: string, status: number) => Response.json({ state }, { status })
    if (!config.secret || !config.from || !config.origin) return reply('failed', 503)
    if (request.method !== 'POST' || request.headers.get('origin') !== config.origin)
      return reply('invalid', 403)
    if (request.headers.get('content-type')?.split(';')[0] !== 'application/json' || !request.body)
      return reply('invalid', 400)
    const now = Date.now()
    for (const [key, val] of rates) if (val.end <= now) rates.delete(key)
    const rate = rates.get(clientIp) ?? { count: 0, end: now + 60000 }
    if (++rate.count > 4 || rates.size >= 10000) return reply('limited', 429)
    rates.set(clientIp, rate)
    try {
      const reader = request.body.getReader(),
        decoder = new TextDecoder()
      let text = '',
        size = 0
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        if ((size += value.byteLength) > 24576) {
          await reader.cancel()
          return reply('invalid', 413)
        }
        text += decoder.decode(value, { stream: true })
      }
      const raw = JSON.parse(text + decoder.decode())
      if (!raw || raw.website) return reply('invalid', 400)
      const { data, errors } = validate({
        name: raw.name,
        email: raw.email,
        subject: raw.subject ?? '',
        message: raw.message,
      })
      if (Object.keys(errors).length) return reply('invalid', 400)
      try {
        const ok = await deliver(
          {
            to: profile.email,
            from: config.from,
            replyTo: data.email,
            subject: data.subject || 'Portfolio enquiry',
            text: body(data),
          },
          config.secret,
        )
        return ok ? reply('accepted', 202) : reply('failed', 502)
      } catch {
        return reply('failed', 502)
      }
    } catch {
      return reply('invalid', 400)
    }
  }
}
