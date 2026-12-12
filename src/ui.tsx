// Small shared interface pieces.
import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'

/** The sliding indicator under the active step or tab. Indicators with the same id glide between positions. */
export function Ink({ id }: { id: string }) {
  return <motion.span layoutId={id} className="ink" transition={{ type: 'spring', duration: 0.4, bounce: 0.15 }} />
}

const still = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** A number that counts to its value when it first appears and whenever it changes. */
export function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(still() ? value : 0)
  const from = useRef(0)
  useEffect(() => {
    if (still()) return setShown(value)
    const start = from.current
    const t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / 500)
      const eased = 1 - Math.pow(1 - k, 4)
      const v = Math.round(start + (value - start) * eased)
      from.current = v
      setShown(v)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return <>{shown}</>
}
