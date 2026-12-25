import { useEffect, useRef, useState } from 'react'
import { Link, Camera, Mail, MessageCircleMore } from 'lucide-react'
import { profile } from '../data/profile'
import { publicHome } from './publicHome'
import './social.css'

const links = [
  [
    'GitHub',
    profile.github,
    <svg viewBox="0 0 24 24">
      <path
        fill="currentColor"
        d="M6 19q-3 0-4-4 2 0 3 2l2 .2v-2q-5-1-5-6 0-2 2-4L4 2l4 2q4-1 7 0l4-2 .3 3q2 2 2 5 0 4-5 5v6h-3v-5h-2v5H8v-3Z"
      />
    </svg>,
  ],
  [
    'LinkedIn',
    profile.linkedin,
    <svg viewBox="0 0 24 24" fill="currentColor">
      <circle cx="5" cy="5" r="2" />
      <path d="M3 9h4v12H3zm7 0h4v1.5C16 7.5 21 8 21 14v7h-4v-7c0-3-3-3-3 0v7h-4z" />
    </svg>,
  ],
  ['Email', profile.mailto, <Mail />],
  ['WhatsApp', profile.whatsapp, <MessageCircleMore />],
  ['Instagram', profile.instagram, <Camera />],
] as const

export function SocialLinks() {
  const [hover, setHover] = useState('')
  const [focus, setFocus] = useState('')
  const [status, setStatus] = useState('')
  const [manual, setManual] = useState('')
  const reset = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const attempt = useRef(0)
  useEffect(
    () => () => {
      attempt.current++
      clearTimeout(reset.current)
    },
    [],
  )
  async function copyHome() {
    const id = ++attempt.current
    clearTimeout(reset.current)
    setManual('')
    setStatus('')
    const url = publicHome(
      import.meta.env.VITE_PUBLIC_SITE_URL ?? '',
      import.meta.env.BASE_URL,
      document.baseURI,
      import.meta.env.VITE_PUBLIC_SITE_HOST ?? '',
    )
    if (!url) {
      setStatus('Public link available after launch.')
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      if (id !== attempt.current) return
      setStatus('Link copied')
      reset.current = setTimeout(() => setStatus(''), 2000)
    } catch {
      if (id !== attempt.current) return
      setStatus('Select the address to copy it manually.')
      setManual(url)
    }
  }
  useEffect(() => {
    if (!hover && !focus) return
    function dismiss(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setHover('')
        setFocus('')
      }
    }
    document.addEventListener('keydown', dismiss)
    return () => document.removeEventListener('keydown', dismiss)
  }, [hover, focus])
  const active = hover || focus
  function events(label: string) {
    return {
      'aria-label': label,
      'data-active': active === label || undefined,
      onPointerEnter: () => setHover(label),
      onPointerLeave: () => setHover(''),
      onFocus: () => {
        setHover('')
        setFocus(label)
      },
      onBlur: () => setFocus(''),
    }
  }
  function face(label: string, icon: React.ReactNode) {
    return (
      <>
        <span aria-hidden="true" className="social-disc">
          {icon}
        </span>
        <span aria-hidden="true" className="social-label">
          {label}
        </span>
      </>
    )
  }
  return (
    <section aria-label="Connect" className="social">
      <h3>Connect</h3>
      <div className="social-row">
        {links.map(([label, href, icon]) => (
          <a
            key={label}
            href={href}
            target={label === 'Email' ? undefined : '_blank'}
            rel="noopener noreferrer"
            {...events(label)}
          >
            {face(label, icon)}
          </a>
        ))}
        <button type="button" onClick={copyHome} {...events('Copy portfolio link')}>
          {face('Copy portfolio link', <Link />)}
        </button>
      </div>
      <p role="status">{status}</p>
      {manual && (
        <input
          aria-label="Public portfolio address"
          readOnly
          value={manual}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </section>
  )
}
