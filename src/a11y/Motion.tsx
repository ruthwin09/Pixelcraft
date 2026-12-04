import type { ReactNode } from 'react'
import { motion, type HTMLMotionProps } from 'motion/react'
import { useCalm } from './useCalm'

export function useMotion(): { animated: boolean; durationMs: (ms: number) => number } {
  const { calm } = useCalm()
  return {
    animated: !calm,
    durationMs: (ms: number) => (calm ? 0 : ms),
  }
}

interface MotionGateProps {
  children: ReactNode
  fallback: ReactNode
}

/**
 * Central Motion Gate (Section 11).
 * Every react-bits / animated component renders inside <Motion>; Calm Mode swaps it for a static fallback.
 */
export function Motion({ children, fallback }: MotionGateProps) {
  const { animated } = useMotion()
  return <>{animated ? children : fallback}</>
}

interface MotionPanelProps extends HTMLMotionProps<'div'> {
  children: ReactNode
  className?: string
}

export function MotionPanel({ children, className, initial, animate, exit, transition, ...rest }: MotionPanelProps) {
  const { animated } = useMotion()
  if (!animated) {
    return <div className={className}>{children}</div>
  }
  return (
    <motion.div
      className={className}
      initial={initial ?? { opacity: 0, y: 8 }}
      animate={animate ?? { opacity: 1, y: 0 }}
      exit={exit ?? { opacity: 0, y: 6 }}
      transition={transition ?? { duration: 0.3, ease: 'easeOut' }}
      {...rest}
    >
      {children}
    </motion.div>
  )
}
