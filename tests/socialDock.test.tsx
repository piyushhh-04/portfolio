import { test, expect, vi, afterEach } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import SocialDock from '../src/components/SocialDock'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test.each([true, false])('clipboard success %s', async (success) => {
  const writeText = vi.fn(async () => {
    if (!success) throw Error()
  })
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  render(<SocialDock />)
  fireEvent.click(screen.getByRole('button', { name: 'Copy portfolio link' }))
  expect(writeText).toHaveBeenCalledWith(window.location.origin + '/')
  await screen.findByText(success ? 'Copied!' : 'Copy failed')
})

test('social links open external profiles in a new tab and mail directly', () => {
  render(<SocialDock />)
  expect(screen.getAllByRole('link')).toHaveLength(5)
  for (const link of screen.getAllByRole('link')) {
    if (link.getAttribute('href')?.startsWith('mailto:')) {
      expect(link.hasAttribute('target')).toBe(false)
    } else {
      expect(link.getAttribute('target')).toBe('_blank')
      expect(link.getAttribute('rel')).toBe('noopener noreferrer')
    }
  }
})
