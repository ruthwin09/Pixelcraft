import { useState } from 'react'
import { motion } from 'motion/react'
import { Motion } from '../a11y/Motion'

type GuideKey = 'fire' | 'quake' | 'flood'

const GUIDANCE_DATA: Record<
  GuideKey,
  {
    label: string
    accent: string
    before: string[]
    during: string[]
    after: string[]
  }
> = {
  fire: {
    label: 'Fire',
    accent: '#E0A33A',
    before: [
      'Find two exits from every floor you use, and check that stairwell doors are never blocked.',
      'Learn where manual alarm pull stations and extinguishers are, and join every drill.',
      'Agree on an assembly plaza outside with the people you work or live with.',
    ],
    during: [
      'Leave the moment an alarm sounds or smoke is noticed. Do not wait for confirmation.',
      'Stay low beneath haze where cooler air sits.',
      'Touch a closed door with the back of your hand. If warm, keep it shut and use another route.',
      'Use stairs, never lifts, and close doors behind you.',
      'If unable to exit, seal door gaps with cloth, signal from a window, and call 112 or 101.',
    ],
    after: [
      'Go straight to the assembly point and be counted.',
      'Tell the warden or responders if anyone may still be inside and which room they were in.',
      'Stay outside until fire services confirm the building is clear.',
    ],
  },
  quake: {
    label: 'Earthquake',
    accent: '#C79A5E',
    before: [
      'Secure tall shelving and heavy equipment; keep heavy items on lower shelves.',
      'Identify a sturdy desk or table for cover away from exterior glass.',
      'Keep a torch and go-bag reachable in low light.',
    ],
    during: [
      'Drop to hands and knees, cover your head and neck, and hold onto sturdy furniture.',
      'Stay under cover until shaking stops completely rather than running through aisles.',
      'Keep clear of glass partitions, overhead fixtures, and tall cabinets.',
    ],
    after: [
      'Expect aftershocks and take cover again if shaking resumes.',
      'Use stairwells—never lifts—and assist colleagues who need help.',
      'Move to open ground away from building facades and glass.',
    ],
  },
  flood: {
    label: 'Flood',
    accent: '#4FB0D0',
    before: [
      'Check whether your building basement or approach sits in a flood-prone zone.',
      'Keep essential ID copies, medicines, and a power bank in a waterproof pouch.',
      'Know the dry upper-level route before monsoon warnings escalate.',
    ],
    during: [
      'Move to upper floors as soon as water begins entering; do not wait for instructions.',
      'Never walk or drive through moving water or descend into underground garages.',
      'Avoid lifts and keep clear of floor power strips, cables, and electrical risers.',
    ],
    after: [
      'Remain on dry upper ground until authorities confirm safe access.',
      'Do not energize wet electrical panels before inspection.',
      'Report missing colleagues immediately at the dry assembly point.',
    ],
  },
}

const GO_BAG_ITEMS = [
  'Drinking water',
  'Torch',
  'Phone power bank',
  'Whistle',
  'First-aid kit',
  'Copies of ID',
  'Regular medicines',
  'Some cash',
]

export function GuidanceSection({ onPracticeScenario }: { onPracticeScenario: (id: 'fire' | 'earthquake' | 'flood') => void }) {
  const [tab, setTab] = useState<GuideKey>('fire')
  const current = GUIDANCE_DATA[tab]

  const mapScenarioId = (k: GuideKey) => (k === 'quake' ? 'earthquake' : k)

  return (
    <section
      id="guidance"
      className="relative z-10 border-t border-white/10 bg-[#0A1215] px-6 py-16 text-[#E9E6DC]"
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-[#8FD0C7]">
              Preparedness Field Guide
            </span>
            <h2 className="font-serif-report text-3xl md:text-5xl font-semibold mt-1">
              What to do when it happens
            </h2>
            <p className="mt-2 max-w-2xl text-sm md:text-base text-[#CBD5E1]">
              Short, practical steps for the three scenarios in the 3D simulator. Review them once,
              then test your decisions under time pressure.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onPracticeScenario(mapScenarioId(tab))}
            className="rounded-lg px-4 py-2 text-xs font-semibold text-[#0B1519] transition-transform hover:-translate-y-0.5 cursor-pointer"
            style={{ backgroundColor: current.accent }}
          >
            Practice {current.label} in 3D Simulator →
          </button>
        </div>

        <div className="mt-7 flex flex-wrap gap-2" role="tablist" aria-label="Disaster preparedness guidance">
          {(['fire', 'quake', 'flood'] as GuideKey[]).map((key) => {
            const active = tab === key
            const item = GUIDANCE_DATA[key]
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(key)}
                className="rounded-full border px-5 py-2 text-xs font-semibold transition-colors cursor-pointer"
                style={
                  active
                    ? {
                        backgroundColor: item.accent,
                        borderColor: item.accent,
                        color: '#0B1519',
                      }
                    : {
                        borderColor: 'rgba(233,230,220,0.18)',
                        color: '#CBD5E1',
                      }
                }
              >
                {item.label}
              </button>
            )
          })}
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-3" role="tabpanel">
          {(
            [
              ['Before', current.before],
              ['During', current.during],
              ['After', current.after],
            ] as const
          ).map(([heading, items], colIdx) => (
            <div
              key={`${tab}-${heading}`}
              className="border-t-[3px] pt-3.5"
              style={{ borderColor: current.accent }}
            >
              <h3 className="font-serif-report text-2xl font-semibold mb-3">{heading}</h3>
              <ul className="space-y-0">
                {items.map((text, idx) => {
                  const row = (
                    <li
                      key={text}
                      className="relative border-b border-white/10 py-2.5 pl-4 text-sm leading-relaxed text-[#E2E8F0]"
                    >
                      <span
                        className="absolute left-0 top-4 h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: current.accent }}
                        aria-hidden="true"
                      />
                      {text}
                    </li>
                  )
                  return (
                    <Motion key={text} fallback={row}>
                      <motion.li
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.28, delay: (colIdx * 3 + idx) * 0.03 }}
                        className="relative border-b border-white/10 py-2.5 pl-4 text-sm leading-relaxed text-[#E2E8F0]"
                      >
                        <span
                          className="absolute left-0 top-4 h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: current.accent }}
                          aria-hidden="true"
                        />
                        {text}
                      </motion.li>
                    </Motion>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 border-t border-white/10 pt-6">
          <h3 className="font-serif-report text-xl font-semibold mb-3">
            Keep a go-bag by the door
          </h3>
          <div className="flex flex-wrap gap-2">
            {GO_BAG_ITEMS.map((item) => (
              <span
                key={item}
                className="rounded-full border border-white/15 bg-white/[0.03] px-3.5 py-1.5 text-xs text-[#CBD5E1]"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
