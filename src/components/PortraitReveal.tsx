import { useEffect, useRef } from 'react'
import { useMotion } from '../motion/Motion'
import { mountPortraitReveal } from '../motion/portraitReveal'
import './portrait.css'

type Props = { front: string; back: string; compact?: boolean }

export function PortraitReveal({ front, back, compact = false }: Props) {
  const layer = useRef<HTMLCanvasElement>(null)
  const { reduced } = useMotion()
  useEffect(() => {
    if (!reduced && layer.current) return mountPortraitReveal(layer.current, front, back, compact)
  }, [front, back, compact, reduced])
  return reduced ? null : (
    <canvas
      ref={layer}
      className={compact ? 'portrait-reveal' : 'portrait-reveal precise'}
      aria-hidden="true"
    />
  )
}
