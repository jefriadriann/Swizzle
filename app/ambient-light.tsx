'use client'

import { useEffect, useRef } from 'react'

export function AmbientLight() {
  const light = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const target = light.current
    if (!target) return

    const motion = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
    let frame = 0
    let x = 0
    let y = 0

    function hide() {
      target?.removeAttribute('data-active')
    }

    function move(event: PointerEvent) {
      if (!motion.matches || event.pointerType !== 'mouse') return
      x = event.clientX
      y = event.clientY
      if (frame) return
      frame = requestAnimationFrame(() => {
        target?.style.setProperty('--light-x', x + 'px')
        target?.style.setProperty('--light-y', y + 'px')
        target?.setAttribute('data-active', '')
        frame = 0
      })
    }

    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', hide)
    window.addEventListener('blur', hide)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', hide)
      window.removeEventListener('blur', hide)
    }
  }, [])

  return <div ref={light} className="ambient-light" aria-hidden="true" />
}
