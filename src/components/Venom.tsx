import { useLayoutEffect, useRef } from 'react'
import { profile } from '../data/profile'
import { useMotion } from '../motion/Motion'
import { mountVenom } from '../motion/venom'

export function Venom({ label = 'View résumé' }: { label?: string }) {
  const link = useRef<HTMLAnchorElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const { reduced, fine } = useMotion()
  useLayoutEffect(() => {
    const el = link.current!
    const ink = canvas.current!
    if (!ink.getContext('2d') || typeof Path2D === 'undefined') return

    // Defer the second button's artwork until Contact reaches the viewport.
    let renderer: ReturnType<typeof mountVenom> | undefined
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        renderer ??= mountVenom(el, ink, label.toUpperCase(), reduced, fine)
      }
      renderer?.setVisible(entry.isIntersecting)
    })
    observer.observe(el)
    return () => {
      observer.disconnect()
      renderer?.dispose()
    }
  }, [label, fine, reduced])
  return (
    <a
      className="venom precise"
      ref={link}
      target="_blank"
      rel="noopener"
      href={profile.resume}
      draggable={false}
    >
      <span>{label}</span>
      <canvas ref={canvas} aria-hidden="true" />
    </a>
  )
}
