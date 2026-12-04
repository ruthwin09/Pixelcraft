import { useCalm } from '../a11y/useCalm'

export function CalmToggle({ dark = false }: { dark?: boolean }) {
  const { calm, toggleCalm } = useCalm()

  return (
    <button
      type="button"
      role="switch"
      aria-checked={calm}
      aria-label="Calm Mode"
      onClick={() => toggleCalm()}
      data-testid="calm-toggle"
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
        dark
          ? calm
            ? 'border-[#E0A33A] bg-[#E0A33A]/20 text-[#F6F1E7]'
            : 'border-white/20 bg-white/5 text-[#CBD5E1] hover:bg-white/10'
          : calm
            ? 'border-[#4A6FA5] bg-[#4A6FA5] text-white'
            : 'border-[#CBD5E1] bg-white text-[#1F2933] hover:bg-[#F1F5F9]'
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          calm ? (dark ? 'bg-[#E0A33A]' : 'bg-white') : 'bg-[#64748B]'
        }`}
      />
      Calm Mode: {calm ? 'On' : 'Off'}
    </button>
  )
}
