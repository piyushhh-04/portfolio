import { useEffect, useRef } from 'react'
import { useMotion } from '../motion/Motion'
import { mountPortraitReveal } from '../motion/portraitReveal'
import './portrait.css'

export function PortraitReveal({ src }: { src: string }) {
  const layer = useRef<HTMLCanvasElement>(null)
  const { fine, reduced } = useMotion()
  const enabled = fine && !reduced
  useEffect(() => {
    if (enabled && layer.current) return mountPortraitReveal(layer.current, src)
  }, [src, enabled])
  return enabled ? <canvas ref={layer} className="portrait-reveal" aria-hidden="true" /> : null
}
