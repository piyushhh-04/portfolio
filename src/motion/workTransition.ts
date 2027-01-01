// The scroll range is the entrance of the real projects section. The gallery
// stays in document flow, including while a touch scroll is coasting.
export function mountWorkTransition(home: HTMLElement, projects: HTMLElement, pinned: boolean) {
  const timeline =
    typeof ViewTimeline !== 'undefined' && CSS.supports('animation-range: entry 0% entry 100%')
      ? new ViewTimeline({ subject: projects, inset: '0px' })
      : null
  const animations: Animation[] = []
  function track(element: Element, frames: Keyframe[]) {
    // Hold both ends outside the moving interval, including on reverse scroll.
    if (frames[0].offset) frames.unshift({ ...frames[0], offset: 0 })
    const lastFrame = frames[frames.length - 1]
    if (lastFrame.offset !== undefined && lastFrame.offset !== 1) {
      frames.push({ ...lastFrame, offset: 1 })
    }
    const animation = element.animate(
      frames,
      timeline
        ? { timeline, rangeStart: 'entry 0%', rangeEnd: 'entry 100%', fill: 'both' }
        : { duration: 1000, fill: 'both' },
    )
    if (!timeline) animation.pause()
    animations.push(animation)
  }

  const stage = home.querySelector<HTMLElement>('.stage')!
  // Short phones must be able to scroll the bottom of the hero into view
  // before it sticks. Use the stable small viewport to ignore browser chrome.
  const fit = new ResizeObserver(([entry]) => {
    stage.style.top = `min(0px, 100svh - ${entry.contentRect.height}px)`
  })
  if (pinned) {
    fit.observe(stage)
    track(home.querySelector('.baseline')!, [
      { opacity: 1, transform: 'translateY(0)' },
      { opacity: 0, transform: 'translateY(12px)', offset: 0.1 },
    ])
    track(home.querySelector('.identity')!, [
      { transform: 'translateY(0) scale(1)', opacity: 1 },
      { opacity: 0.96, offset: 0.25 },
      { transform: 'translateY(-14svh) scale(0.78)', opacity: 0, offset: 0.77 },
    ])
    track(home.querySelector('.lens-position')!, [
      { transform: 'translateY(0) rotate(0deg) scale(1)', opacity: 1 },
      { opacity: 1, offset: 0.28 },
      { transform: 'translateY(-19svh) rotate(-8deg) scale(0.72)', opacity: 0, offset: 0.84 },
    ])
    track(home.querySelector('.trajectory')!, [
      { transform: 'rotate(0deg)' },
      { transform: 'rotate(-38deg)', offset: 0.75 },
    ])
  }

  const horizon = projects.querySelector('.work-horizon')!
  track(horizon, [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0, offset: 0.98 }])
  // Follow the quadratic stroke in the SVG. Using percentages of a full-size
  // carrier keeps the bead round and on the arc at every aspect ratio.
  track(
    horizon.querySelector('i')!,
    Array.from({ length: 33 }, (_, i) => {
      const x = i / 32
      const y = 8 + 280 * (x - 0.5) ** 2
      return { transform: `translate(${100 * x}%, ${y}%)`, offset: 0.03 + 0.86 * x }
    }),
  )
  track(projects.querySelector('.section-top')!, [
    { transform: 'translateY(36px)', opacity: 0, offset: 0.08 },
    { transform: 'translateY(0)', opacity: 1, offset: 0.36 },
  ])
  projects.querySelectorAll('.gallery article:nth-child(-n+2)').forEach((card, i) => {
    track(card, [
      { transform: 'translateY(52px)', offset: 0.16 + i * 0.07 },
      { transform: 'translateY(0)', offset: 0.68 + i * 0.08 },
    ])
  })

  // Older browsers scrub the same keyframes. Measure only when layout changes.
  let resize: ResizeObserver | undefined
  let end = 0,
    distance = 0,
    last = -1
  function seek() {
    const progress = Math.min(1, Math.max(0, 1 - (end - scrollY) / distance))
    if (progress === last) return
    last = progress
    for (const animation of animations) animation.currentTime = progress * 1000
  }
  function measure() {
    end = projects.getBoundingClientRect().top + scrollY
    distance = document.documentElement.clientHeight
    seek()
  }
  if (!timeline) {
    measure()
    resize = new ResizeObserver(measure)
    resize.observe(home)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', seek, { passive: true })
  }

  return () => {
    fit.disconnect()
    stage.style.removeProperty('top')
    resize?.disconnect()
    window.removeEventListener('resize', measure)
    window.removeEventListener('scroll', seek)
    for (const animation of animations) animation.cancel()
  }
}
