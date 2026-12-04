import { useEffect } from 'react'
import { useSimStore } from '../engine/store'

export function CreditsModal() {
  const creditsOpen = useSimStore((s) => s.creditsOpen)
  const setCreditsOpen = useSimStore((s) => s.setCreditsOpen)

  useEffect(() => {
    if (!creditsOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCreditsOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [creditsOpen, setCreditsOpen])

  if (!creditsOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="credits-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#CBD5E1] bg-[#F6F1E7] p-6 text-[#1F2933] shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <span className="inline-block rounded bg-[#4A6FA5]/15 px-2 py-0.5 text-[11px] font-semibold tracking-wider text-[#4A6FA5] uppercase mb-1">
              TRAINING SIMULATION
            </span>
            <h2 id="credits-title" className="text-lg font-semibold">
              Credits &amp; Attributions
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCreditsOpen(false)}
            className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-medium hover:bg-[#F1F5F9] cursor-pointer"
          >
            Close
          </button>
        </div>

        <ul className="space-y-3 text-sm leading-relaxed text-[#334155]">
          <li>
            <strong>3D City Models:</strong>{' '}
            <span className="font-medium">kit-cidade-lowpoly</span> by{' '}
            <span className="font-medium">kayquer</span> (CC0 Public Domain Dedication). Selected
            urban blocks, buildings, street tiles, and emergency responder vehicles.
          </li>
          <li>
            <strong>Architectural Skyline Geometry:</strong> Adapted from{' '}
            <span className="font-medium">map3d</span> by{' '}
            <span className="font-medium">cartesiancs</span> (MIT License) for offline polygon
            extrusion, flat-shaded PBR facades, and lighting.
          </li>
          <li>
            <strong>3D VRM Humanoid Demonstrator:</strong>{' '}
            <span className="font-medium">human-three-vrm</span> by{' '}
            <span className="font-medium">Vladimir Mandic</span> (MIT License) using{' '}
            <span className="font-medium">@pixiv/three-vrm</span> and{' '}
            <code>victoria-jeans.vrm</code>.
          </li>
          <li>
            <strong>UI Motion Primitives:</strong>{' '}
            <span className="font-medium">react-bits</span> by{' '}
            <span className="font-medium">David Haz</span> (MIT + Commons Clause). Gated through
            Calm Mode so all motion stops when Calm Mode is active.
          </li>
          <li>
            <strong>Typography:</strong> Self-hosted <span className="font-medium">Inter</span> and{' '}
            <span className="font-medium">Source Serif 4</span> via Fontsource. Zero runtime
            external network requests.
          </li>
          <li>
            <strong>Purpose:</strong> Educational decision-making simulation. Contains no graphic
            content and stores no personal data on any server.
          </li>
        </ul>
      </div>
    </div>
  )
}
