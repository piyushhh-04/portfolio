import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { FaGithub, FaLinkedinIn, FaWhatsapp, FaInstagram } from 'react-icons/fa6'
import { FiMail, FiLink, FiCheck } from 'react-icons/fi'
import { profile } from '../data/profile'
import './SocialDock.css'

const links = [
  ['GitHub', profile.github, FaGithub],
  ['LinkedIn', profile.linkedin, FaLinkedinIn],
  ['Mail', profile.mailto, FiMail],
  ['WhatsApp', profile.whatsapp, FaWhatsapp],
  ['Instagram', profile.instagram, FaInstagram],
] as const

const spring = {
  whileHover: { scale: 1.1 },
  whileTap: { scale: 0.95 },
  transition: { type: 'spring', stiffness: 400, damping: 10 },
} as const

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export default function SocialDock() {
  const [status, setStatus] = useState('Copy link')

  const reduced = useReducedMotion()
  const reset = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(reset.current), [])

  const copy = async () => {
    // Uses whatever domain the site is opened from, so it stays correct after any redeploy.
    const ok = await copyText(`${window.location.origin}/`)
    setStatus(ok ? 'Copied!' : 'Copy failed')
    window.clearTimeout(reset.current)
    reset.current = window.setTimeout(() => setStatus('Copy link'), 1800)
  }

  return (
    <div className="social-dock precise">
      <p>Find me on</p>
      <ul>
        {links.map(([name, href, Icon]) => (
          <li key={name}>
            <motion.a
              className="social-btn"
              href={href}
              aria-label={name}
              {...(reduced ? {} : spring)}
              {...(href.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}
            >
              <Icon aria-hidden="true" />
            </motion.a>
            <span className="social-tip" aria-hidden="true">
              {name}
            </span>
          </li>
        ))}
        <li>
          <motion.button
            type="button"
            className="social-btn"
            onClick={copy}
            aria-label="Copy portfolio link"
            {...(reduced ? {} : spring)}
          >
            {status === 'Copied!' ? <FiCheck aria-hidden="true" /> : <FiLink aria-hidden="true" />}
          </motion.button>
          <span
            className="social-tip"
            role="status"
            data-result={status !== 'Copy link' || undefined}
          >
            {status}
          </span>
        </li>
      </ul>
    </div>
  )
}
