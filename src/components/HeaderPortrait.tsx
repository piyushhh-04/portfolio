import { useEffect, useState } from 'react'
import { profile } from '../data/profile'
import './portrait.css'

const key = 'portfolio.header-welcome'
let seenInMemory = false
function seen() {
  try {
    return seenInMemory || sessionStorage.getItem(key) === '1'
  } catch {
    return seenInMemory
  }
}
export function HeaderPortrait({ ready }: { ready: boolean }) {
  const [failed, setFailed] = useState(false)
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (!ready || failed || seen()) return
    let start: ReturnType<typeof setTimeout>
    let end: ReturnType<typeof setTimeout>
    let awaitExit = !!location.hash && location.hash !== '#home'
    function cancel() {
      clearTimeout(start)
      clearTimeout(end)
      setShow(false)
    }
    const observer = new IntersectionObserver(([entry]) => {
      cancel()
      if (!entry.isIntersecting) {
        awaitExit = false
        return
      }
      if (awaitExit || seen()) return
      start = setTimeout(() => {
        seenInMemory = true
        try {
          sessionStorage.setItem(key, '1')
        } catch {
          /* in-memory fallback */
        }
        setShow(true)
        end = setTimeout(() => setShow(false), 3020)
      }, 180)
    })
    observer.observe(document.querySelector('#home h1')!)
    function navigate(e: MouseEvent) {
      const link = (e.target as Element).closest('a[href^="#"]')
      if (link && link.getAttribute('href') !== '#home') cancel()
    }
    document.addEventListener('click', navigate)
    window.addEventListener('popstate', cancel)
    return () => {
      cancel()
      observer.disconnect()
      document.removeEventListener('click', navigate)
      window.removeEventListener('popstate', cancel)
    }
  }, [ready, failed])
  if (!profile.portrait || failed) return null
  return (
    <span className="header-portrait" aria-hidden="true">
      <img
        src={profile.portrait.src}
        width="32"
        height="32"
        alt=""
        style={{ objectPosition: profile.portrait.position }}
        onError={() => setFailed(true)}
      />
      {ready && show && (
        <span className="welcome">
          <i />
          <i />
          <i />
          <span className="welcome-cloud">
            <svg viewBox="0 0 120 42">
              <path d="M19 37C2 39 0 19 12 16C10 7 21 3 31 6C38 -1 49 1 55 4C65 -1 76 1 81 5C92 1 104 3 107 11C120 12 122 29 111 33C109 40 97 42 88 37C81 42 70 42 62 38C53 42 44 41 37 38C30 42 22 41 19 37Z" />
            </svg>
            <span>Welcome 😊</span>
          </span>
        </span>
      )}
    </span>
  )
}
