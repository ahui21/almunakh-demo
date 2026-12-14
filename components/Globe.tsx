'use client'

import { useEffect, useRef } from 'react'
import type { Anchor, GlobeState } from '@/globe/scene'

/** Canvas for the three.js globe. three.js is loaded lazily; without WebGL the still image underneath stays. */
export function Globe({ state, children }: { state: GlobeState; children?: React.ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null)
  const S = useRef<GlobeState>(state)
  Object.assign(S.current, state) // the scene reads this object every frame

  useEffect(() => {
    const el = wrap.current!
    const q = new URLSearchParams(location.search) // QA flags: ?snap settles instantly for screenshots, ?nogl shows the no-WebGL fallback
    if (!window.WebGL2RenderingContext || q.has('nogl')) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const snap = reduced || q.has('snap')
    let globe: { start(): void; stop(): void; dispose(): void } | undefined, dead = false, seen = true
    const run = () => (seen && !document.hidden ? globe?.start() : globe?.stop())
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run() })
    io.observe(el); document.addEventListener('visibilitychange', run)

    const land = new Image(); land.src = '/globe/land.png'
    const timer = setTimeout(() => Promise.all([import('@/globe/scene'), land.decode()]).then(([m]) => {
      if (dead) return
      const anchors: Anchor[] = Array.from(el.querySelectorAll<HTMLElement>('[data-at]')).map(a => ({ el: a, at: a.dataset.at as Anchor['at'] }))
      globe = m.createGlobe(canvas.current!, land, S.current, anchors, snap); el.classList.add('gl'); run()
    }).catch(() => {}), 60) // no usable WebGL: the still image stays
    return () => { dead = true; clearTimeout(timer); io.disconnect(); document.removeEventListener('visibilitychange', run); globe?.dispose() }
  }, [])

  return (
    <div className="globe" ref={wrap}>
      <img className="globe-still" src="/globe/still-story.webp" alt="" width="1040" height="1000" />
      <canvas ref={canvas} aria-hidden="true" />
      <div className="tags" aria-hidden="true">{children}</div>
    </div>
  )
}
