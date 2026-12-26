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
    const site = document.getElementById('site')
    let start: number | undefined,
      stop: number | undefined,
      done = false

    // #site keeps the "inert" attribute while the intro curtains are playing
    const run = () => {
      if (done || site?.hasAttribute('inert')) return
      done = true
      start = window.setTimeout(() => {
        setShow(true)
        remember()
      }, 600)
      stop = window.setTimeout(() => setShow(false), 5600)
    }

    const watcher = new MutationObserver(run)
    if (site) watcher.observe(site, { attributes: true, attributeFilter: ['inert'] })
    run()

    return () => {
      watcher.disconnect()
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
