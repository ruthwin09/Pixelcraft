import { useEffect, useRef, useState } from 'react'
import { Motion } from '../a11y/Motion'
import { playPaChime } from '../a11y/sound'
import { CharacterAvatar } from '../art/Avatars'
import { SimIcon } from '../art/Icons'
import { formatCountdown, TOTAL_RUN_DURATION_MS } from '../engine/clock'
import { useSimStore } from '../engine/store'
import { motion } from 'motion/react'

export function Chat() {
  const phase = useSimStore((s) => s.phase)
  const feed = useSimStore((s) => s.feed)
  const hazardLevel = useSimStore((s) => s.hazardLevel)
  const harisCueVisible = useSimStore((s) => s.harisCueVisible)
  const muted = useSimStore((s) => s.muted)
  const sendUserChat = useSimStore((s) => s.sendUserChat)
  const recordInitiative = useSimStore((s) => s.recordInitiative)

  const [draft, setDraft] = useState('')
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const chimedIdsRef = useRef<Set<string>>(new Set())
  const isSilence = phase === 'silence'

  useEffect(() => {
    const el = scrollRef.current
    if (el) {
      el.scrollTop = el.scrollHeight
    }
  }, [feed.length, harisCueVisible])

  useEffect(() => {
    if (isSilence) {
      chimedIdsRef.current.clear()
      return
    }
    for (const msg of feed) {
      if (msg.kind === 'pa' && msg.isChime && !chimedIdsRef.current.has(msg.id)) {
        chimedIdsRef.current.add(msg.id)
        playPaChime(muted)
      }
    }
  }, [feed, isSilence, muted])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!draft.trim()) return
    sendUserChat(draft)
    setDraft('')
  }

  const avatarPose = hazardLevel >= 0.45 ? 'uneasy' : 'calm'

  return (
    <section
      className="flex-1 min-h-0 flex flex-col rounded-xl border border-[#D5CEC0] bg-white shadow-xs overflow-hidden"
      aria-label="Workplace channel and PA feed"
    >
      <div className="shrink-0 flex items-center justify-between border-b border-[#E5DEC9] bg-[#FAF6EE] px-3 py-1.5 text-xs">
        <span className="font-semibold text-[#1F2933]">SafeSpace Channel</span>
        <span className="inline-flex items-center gap-1.5 text-[#64748B]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#3E8E63]" aria-hidden="true" />
          Connected
        </span>
      </div>

      {/* During silence: aria-live OFF and zero dialogue/prompts rendered (R3, Section 11) */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto px-3 py-2 space-y-2"
        role={isSilence ? undefined : 'status'}
        aria-live={isSilence ? 'off' : 'polite'}
        data-testid="chat-feed"
      >
        {!isSilence &&
          feed.map((msg) => {
            const isPa = msg.kind === 'pa'
            const isAck = msg.kind === 'ack'
            const timestamp = formatCountdown(TOTAL_RUN_DURATION_MS - msg.tMs)

            if (isAck) {
              const ackNode = (
                <div
                  key={msg.id}
                  data-testid="neutral-ack"
                  className="text-xs text-[#64748B] pl-10 py-0.5"
                >
                  {msg.text}
                </div>
              )
              return (
                <Motion key={msg.id} fallback={ackNode}>
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                    data-testid="neutral-ack"
                    className="text-xs text-[#64748B] pl-10 py-0.5"
                  >
                    {msg.text}
                  </motion.div>
                </Motion>
              )
            }

            const cardContent = (
              <div
                className={`flex items-start gap-2.5 rounded-lg p-2 text-xs ${
                  isPa ? 'border border-[#4A6FA5]/25 bg-[#F1F5FA]' : 'bg-[#FAF6EE]'
                }`}
              >
                <CharacterAvatar
                  character={msg.speaker}
                  pose={avatarPose}
                  size={30}
                  className="shrink-0 mt-0.5"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#1F2933] inline-flex items-center gap-1">
                      {isPa && <SimIcon name="megaphone" size={13} className="text-[#4A6FA5]" />}
                      {msg.speakerName}
                    </span>
                    <span className="text-[10px] tabular-nums text-[#64748B]">{timestamp}</span>
                  </div>
                  {msg.speakerRole && (
                    <div className="text-[10px] text-[#64748B] mb-0.5">{msg.speakerRole}</div>
                  )}
                  <p className="text-[#1F2933] leading-relaxed">{msg.text}</p>
                </div>
              </div>
            )

            return (
              <Motion key={msg.id} fallback={cardContent}>
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                >
                  {cardContent}
                </motion.div>
              </Motion>
            )
          })}

        {/* Haris silent illustration card (Section 7.2: silent illustration only, caption 'Haris is on a call.') */}
        {!isSilence && harisCueVisible && (
          <div
            className="flex items-center gap-2.5 rounded-lg border border-[#E5DEC9] bg-[#FAF6EE] p-2 text-xs"
            data-testid="haris-silent-card"
          >
            <CharacterAvatar character="haris" pose={avatarPose} size={30} className="shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-[#1F2933]">Room 4B · Glass Partition</div>
              <div className="text-[#475569]">Haris is on a call.</div>
            </div>
          </div>
        )}
      </div>

      {/* Chat input counts as initiative when typed/sent, with zero visible prompt during silence */}
      <form
        onSubmit={handleSubmit}
        className="shrink-0 border-t border-[#E5DEC9] bg-[#FAF6EE] px-2.5 py-1.5 flex items-center gap-2"
      >
        <input
          type="text"
          value={draft}
          onFocus={() => recordInitiative('chat-focus')}
          onChange={(e) => {
            setDraft(e.target.value)
            if (e.target.value.length > 0) {
              recordInitiative('chat-type')
            }
          }}
          aria-label="Workspace message input"
          placeholder={isSilence ? '' : 'Message channel...'}
          className="flex-1 min-w-0 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs text-[#1F2933] placeholder:text-[#94A3B8]"
        />
        <button
          type="submit"
          className="rounded-md border border-[#4A6FA5] bg-[#4A6FA5] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#3D5D8C] cursor-pointer"
        >
          Send
        </button>
      </form>
    </section>
  )
}
