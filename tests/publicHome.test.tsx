import { test, expect, vi, afterEach } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { publicHome } from '../src/contact/publicHome'
import { SocialLinks } from '../src/contact/SocialLinks'
afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})
test('canonical, production base and unavailable preview addresses', () => {
  const resolve = (url: string, host = '') =>
    publicHome(url, '/folio/', 'https://example.test/folio/?x#contact', host)
  expect(resolve('', 'example.test')).toBe('https://example.test/folio/')
  expect(resolve('https://custom.test/a/?x#y')).toBe('https://custom.test/a/')
  for (const url of [
    '',
    'broken',
    'http://example.test',
    'https://a:b@example.test',
    'https://localhost',
    'https://192.168.1.1',
    'https://[::1]',
  ])
    expect(resolve(url)).toBeNull()
})
test.each([true, false])('clipboard success %s', async (success) => {
  vi.stubEnv('VITE_PUBLIC_SITE_URL', 'https://portfolio.test/me/')
  const writeText = vi.fn(async () => {
    if (!success) throw Error()
  })
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  render(<SocialLinks />)
  fireEvent.click(screen.getByRole('button', { name: 'Copy portfolio link' }))
  expect(writeText).toHaveBeenCalledWith('https://portfolio.test/me/')
  if (success) await screen.findByText('Link copied')
  else
    expect(((await screen.findByRole('textbox')) as HTMLInputElement).value).toBe(
      'https://portfolio.test/me/',
    )
})
