import { createContext, useContext, useEffect } from 'react'

export type FrameListener = (timeMs: number) => void

export const ScrollFrameContext = createContext<((cb: FrameListener) => () => void) | null>(null)

/**
 * Registers a callback that runs inside the exact same requestAnimationFrame
 * loop right after Lenis updates scroll positions. Keeps WebGL planes synced
 * with DOM rects and captions without frame drift.
 */
export function useSyncScrollFrame(callback: FrameListener | null) {
  const register = useContext(ScrollFrameContext)

  useEffect(() => {
    if (!callback) return

    // Fallback standalone rAF when rendered outside SmoothScroll
    if (!register) {
      let rafId = 0
      const loop = (now: number) => {
        callback(now)
        rafId = window.requestAnimationFrame(loop)
      }
      rafId = window.requestAnimationFrame(loop)
      return () => window.cancelAnimationFrame(rafId)
    }

    return register(callback)
  }, [register, callback])
}
