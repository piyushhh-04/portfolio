import type { ComponentProps } from 'react'
import './HaloButton.css'

export default function HaloButton({
  href = '#projects',
  children = 'Explore projects',
  className = '',
  ...props
}: ComponentProps<'a'>) {
  return (
    <a href={href} className={`halo-btn ${className}`} {...props}>
      <span className="halo-aura" aria-hidden="true" />
      <span className="halo-orb" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="20" height="20">
          <path
            fill="currentColor"
            d="M12 2Q13.6 10.4 22 12Q13.6 13.6 12 22Q10.4 13.6 2 12Q10.4 10.4 12 2Z"
          />
        </svg>
      </span>
      <span className="halo-label">{children}</span>
    </a>
  )
}
