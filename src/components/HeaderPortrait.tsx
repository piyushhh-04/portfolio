import { useState } from 'react'
import { profile } from '../data/profile'
import './portrait.css'

export function HeaderPortrait() {
  const [failed, setFailed] = useState(false)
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
    </span>
  )
}
