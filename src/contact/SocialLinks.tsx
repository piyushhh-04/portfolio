import { useState } from 'react'
import { Camera, Mail, MessageCircleMore } from 'lucide-react'
import { profile } from '../data/profile'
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
  ['LinkedIn', profile.linkedin, <b>in</b>],
  ['Email', profile.mailto, <Mail />],
  ['WhatsApp', profile.whatsapp, <MessageCircleMore />],
  ['Instagram', profile.instagram, <Camera />],
] as const

export function SocialLinks() {
  const [hover, setHover] = useState('')
  const [focus, setFocus] = useState('')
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
      <div
        className="social-row"
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setHover('')
            setFocus('')
          }
        }}
      >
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
      </div>
    </section>
  )
}
