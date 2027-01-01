import { useEffect, useState } from 'react'
import './WelcomeBubble.css'

const KEY = 'welcome-shown'
let shownInMemory = false
const seen = () => {
  try {
    return shownInMemory || sessionStorage.getItem(KEY) === '1'
  } catch {
    return shownInMemory
  }
}
const remember = () => {
  shownInMemory = true
  try {
    sessionStorage.setItem(KEY, '1')
  } catch {
    /* storage blocked */
  }
}

export default function WelcomeBubble() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (seen()) return
    // Header mounts this only after the intro releases the page.
    const start = window.setTimeout(() => {
      setShow(true)
      remember()
    }, 600)
    const stop = window.setTimeout(() => setShow(false), 5600)
    return () => {
      clearTimeout(start)
      clearTimeout(stop)
    }
  }, [])

  return (
    <div className={`welcome ${show ? 'is-open' : ''}`} role="status">
      {show && <span className="welcome-sr">Welcome</span>}
      <div aria-hidden="true">
        <i />
        <i />
        <i />
        <div className="welcome-cloud">
          <svg viewBox="0 0 180 80">
            <path d="M40 66C18 70 6 54 16 43C4 30 22 14 40 22C46 4 82 2 92 18C106 2 142 6 144 24C166 16 182 36 166 46C180 62 156 76 138 66C126 80 98 78 90 68C78 80 48 80 40 66Z" />
          </svg>
          <span>Welcome 😊</span>
        </div>
      </div>
    </div>
  )
}
