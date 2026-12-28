import { beforeEach, afterEach, test, expect, vi } from 'vitest'
import { render, fireEvent, screen, cleanup, waitFor, act } from '@testing-library/react'
import { Frame } from '../src/sections/Background'
import { MessageForm } from '../src/contact/Contact'
import { projects } from '../src/data/projects'
import { validate } from '../src/contact/message'
import { createContact } from '../server/contact'
beforeEach(() => {
  vi.restoreAllMocks()
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})
test('project priority, distinct colors and repository visibility', () => {
  expect(projects.map((p) => p.slug)).toEqual([
    'CommitVerse',
    'CareerSim-Ai',
    'CodeQuiz',
    'ai-news-aggregator',
    'multi-agent',
    'ai-calendar-agent',
    'TalkFlow',
    'Ai-Question-Generator',
    'MINI-AI-AGENT',
    'Starbucks',
    'Digital_Birthday',
    'BUTTERFLY_PROMISE',
  ])
  expect(new Set(projects.map((p) => p.color)).size).toBe(projects.length)
  expect(new Set(projects.map((p) => p.repo)).size).toBe(projects.length)
  expect(projects.filter((p) => p.visibility === 'private').map((p) => p.slug)).toEqual([
    'ai-news-aggregator',
  ])
  expect(projects.filter((p) => p.privateApiRepo).map((p) => p.slug)).toEqual(['CodeQuiz'])
})
test('blank portrait, failure and temporary image', () => {
  const { rerender, container } = render(<Frame portrait={null} />)
  expect(container.querySelector('img')).toBeNull()
  rerender(<Frame portrait={{ src: '/missing.webp', alt: 'Piyush Rathod' }} />)
  fireEvent.error(screen.getByRole('img'))
  expect(container.querySelector('img')).toBeNull()
  rerender(
    <Frame
      portrait={{
        src: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>',
        alt: 'Piyush Rathod',
        position: '50% 38%',
      }}
    />,
  )
  expect(screen.getByRole('img').style.objectPosition).toBe('50% 38%')
})
const mail = {
  name: ' Guest ',
  email: 'guest@example.org',
  subject: 'Test',
  message: '<b>message</b>',
}
test('trim and validate', () => {
  expect(validate(mail).data.name).toBe('Guest')
  expect(
    Object.keys(
      validate({ name: ' ', subject: 'x\ny', email: 'a@b', message: '1'.repeat(4001) }).errors,
    ),
  ).toHaveLength(4)
})
const config = { origin: 'https://example.org', from: 'mail@example.org', secret: 'fake' }
function request(data: unknown, origin = config.origin) {
  return new Request(config.origin + '/api/contact', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}
test('origin, honeypot, header injection, size, fixed recipient, rate limits', async () => {
  const send = vi.fn(async () => true),
    handle = createContact(config, send)
  expect((await handle(request(mail, 'https://example.com'), 'a')).status).toBe(403)
  for (const input of [{ website: 'trap' }, { email: 'a@b.co\nBcc: evil' }, { name: '' }]) {
    expect((await handle(request({ ...mail, ...input }), 'a')).status).toBe(400)
  }
  expect((await handle(request({ ...mail, message: 'a'.repeat(26000) }), 'a')).status).toBe(413)
  expect((await handle(request(mail), 'a')).status).toBe(429)
  expect(send).not.toHaveBeenCalled()
  expect((await handle(request({ ...mail, to: 'evil@example.org' }), 'b')).status).toBe(202)
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({
      to: 'piyushrathod8204@gmail.com',
      text: expect.stringContaining('<b>message</b>'),
    }),
    'fake',
  )
  expect((await createContact(config, async () => false)(request(mail), 'b')).status).toBe(502)
})
function fill() {
  render(<MessageForm api />)
  for (const [id, value] of Object.entries(mail))
    fireEvent.change(document.getElementById(id)!, { target: { value } })
  fireEvent.submit(screen.getByRole('form'))
}
test.each([202, 400, 429, 500, 0])('API response %i', async (status) => {
  const post = vi.fn(async () => {
    if (!status) throw Error('offline')
    return Response.json({ state: status === 202 ? 'accepted' : 'failed' }, { status })
  })
  vi.stubGlobal('fetch', post)
  fill()
  fireEvent.submit(screen.getByRole('form'))
  expect(post).toHaveBeenCalledTimes(1)
  await waitFor(() =>
    expect(screen.getByRole('status').textContent).toMatch(
      status === 202 ? /Message submitted/ : status === 429 ? /Too many/ : /failed/,
    ),
  )
  expect((document.getElementById('message') as HTMLTextAreaElement).value).toBe(
    status === 202 ? '' : mail.message,
  )
})
test('timeout preserves message', async () => {
  vi.useFakeTimers()
  vi.stubGlobal(
    'fetch',
    (_: string, { signal }: { signal: AbortSignal }) =>
      new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(Error()))),
  )
  fill()
  await act(() => vi.advanceTimersByTimeAsync(10100))
  expect(screen.getByRole('status').textContent).toContain('timed out')
  expect((document.getElementById('message') as HTMLTextAreaElement).value).toBe(mail.message)
})
test('draft opens only an encoded mailto and keeps the written text', () => {
  const openDraft = vi.fn(),
    post = vi.fn()
  vi.stubGlobal('fetch', post)
  render(<MessageForm api={false} openDraft={openDraft} />)
  for (const [id, value] of Object.entries(mail))
    fireEvent.change(document.getElementById(id)!, { target: { value } })
  fireEvent.submit(screen.getByRole('form'))
  const url = new URL(openDraft.mock.calls[0][0])
  expect(url.protocol).toBe('mailto:')
  expect(url.pathname).toBe('piyushrathod8204@gmail.com')
  expect(url.searchParams.get('body')).toBe(mail.message + '\n\nGuest\n' + mail.email)
  expect(screen.getByRole('status').textContent).toContain('Draft requested')
  expect(post).not.toHaveBeenCalled()
  expect((document.getElementById('message') as HTMLTextAreaElement).value).toBe(mail.message)
})
