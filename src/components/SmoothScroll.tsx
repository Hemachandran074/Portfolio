import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ReactLenis, useLenis } from 'lenis/react'
import type { LenisOptions } from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollFrameContext, type FrameListener } from '../hooks/useSyncScrollFrame'

gsap.registerPlugin(ScrollTrigger)

/** Feel of the scroll. Lower lerp means a longer glide. */
const OPTIONS: LenisOptions = {
  lerp: 0.12,
  smoothWheel: true,
  /**
   * Touch is left native. Hijacking it fights the platform's own rubber-band
   * and momentum, which mobile users already read as "smooth".
   */
  syncTouch: false,
  respectReducedMotion: true,
  /** Shared ticker drives the loop instead — see LenisBridge. */
  autoRaf: false,
}

function LenisBridge({ listenersRef }: { listenersRef: React.RefObject<Set<FrameListener>> }) {
  const lenis = useLenis()

  useEffect(() => {
    if (!lenis) return

    // One loop for Lenis, GSAP/ScrollTrigger, and the Three.js scene
    const raf = (time: number) => {
      const timeMs = time * 1000
      lenis.raf(timeMs)
      ScrollTrigger.update()
      listenersRef.current.forEach((listener) => listener(timeMs))
    }

    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)
    ScrollTrigger.refresh()

    return () => {
      lenis.off('scroll', ScrollTrigger.update)
      gsap.ticker.remove(raf)
      gsap.ticker.lagSmoothing(500, 33)
    }
  }, [lenis, listenersRef])

  useEffect(() => {
    if (!lenis) return

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

      const anchor = (event.target as Element | null)?.closest?.('a[href^="#"]')
      if (!(anchor instanceof HTMLAnchorElement)) return

      const hash = anchor.getAttribute('href')
      if (!hash || hash === '#') return

      const target = document.querySelector(hash)
      if (!(target instanceof HTMLElement)) return

      event.preventDefault()
      lenis.scrollTo(target, { force: true })
    }

    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [lenis])

  return null
}

function SmoothScroll({ children }: { children: ReactNode }) {
  const listenersRef = useRef<Set<FrameListener>>(new Set())
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  )

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReducedMotion(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const registerListener = useCallback((cb: FrameListener) => {
    listenersRef.current.add(cb)
    return () => {
      listenersRef.current.delete(cb)
    }
  }, [])

  // Under prefers-reduced-motion, disable smooth scrolling completely
  if (reducedMotion) {
    return <>{children}</>
  }

  return (
    <ScrollFrameContext.Provider value={registerListener}>
      <ReactLenis root options={OPTIONS}>
        <LenisBridge listenersRef={listenersRef} />
        {children}
      </ReactLenis>
    </ScrollFrameContext.Provider>
  )
}

export default SmoothScroll
