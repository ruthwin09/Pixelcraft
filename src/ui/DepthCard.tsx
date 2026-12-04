import { useState, type ReactNode } from 'react'
import { useMotion } from '../a11y/Motion'

interface DepthCardProps {
  children: ReactNode
  className?: string
  maxTiltDeg?: number
}

/**
 * Subtle 3D perspective depth & pointer micro-tilt card (Section 8.5).
 * Automatically flattens to a static container in Calm Mode (R12).
 */
export function DepthCard({ children, className = '', maxTiltDeg = 2.5 }: DepthCardProps) {
  const { animated } = useMotion()
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })

  if (!animated) {
    return <div className={className}>{children}</div>
  }

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    setTilt({
      rx: Number((-ny * maxTiltDeg).toFixed(2)),
      ry: Number((nx * maxTiltDeg).toFixed(2)),
    })
  }

  return (
    <div
      onPointerMove={handleMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
      className={className}
      style={{
        transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        transformStyle: 'preserve-3d',
      }}
    >
      {children}
    </div>
  )
}
