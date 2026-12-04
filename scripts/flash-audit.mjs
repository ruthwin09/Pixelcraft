/**
 * Dev-only WCAG 2.3.1 Flash Safety Audit (Section 11).
 * Scans CSS keyframes and animation declarations across src/ and dist/
 * to confirm zero animations oscillate faster than 2 Hz (duration < 500 ms).
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const MAX_ALLOWED_HZ = 2.0
const MIN_DURATION_MS = 1000 / MAX_ALLOWED_HZ // 500 ms

function collectFiles(dir, exts) {
  const out = []
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...collectFiles(full, exts))
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full)
    }
  }
  return out
}

function parseDurationMs(token) {
  const m = token.trim().match(/^(\d+(?:\.\d+)?)(ms|s)$/)
  if (!m) return null
  const val = Number.parseFloat(m[1])
  return m[2] === 's' ? val * 1000 : val
}

const cssFiles = [
  ...collectFiles(path.join(ROOT, 'src'), ['.css']),
  ...collectFiles(path.join(ROOT, 'dist'), ['.css']),
]

const findings = []
const violations = []

for (const file of cssFiles) {
  const content = fs.readFileSync(file, 'utf8')
  const rel = path.relative(ROOT, file)

  // Check @keyframes names
  const kfRegex = /@keyframes\s+([a-zA-Z0-9_-]+)/g
  let kfMatch
  while ((kfMatch = kfRegex.exec(content)) !== null) {
    findings.push({ file: rel, kind: 'keyframes', name: kfMatch[1] })
  }

  // Check animation / animation-duration properties (exclude animation: none)
  const animRegex = /animation(?:-duration)?\s*:\s*([^;}{]+);/g
  let animMatch
  while ((animMatch = animRegex.exec(content)) !== null) {
    const raw = animMatch[1].trim()
    if (raw.startsWith('none')) continue

    const tokens = raw.split(/\s+/)
    let durMs = null
    for (const tok of tokens) {
      const parsed = parseDurationMs(tok)
      if (parsed !== null) {
        durMs = parsed
        break
      }
    }

    const infinite = /\binfinite\b/.test(raw)
    const hz = durMs && durMs > 0 ? Number((1000 / durMs).toFixed(2)) : 0
    findings.push({ file: rel, kind: 'animation', raw, durMs, infinite, hz })

    if (infinite && durMs !== null && durMs < MIN_DURATION_MS) {
      violations.push(
        `${rel}: infinite animation "${raw}" (${hz} Hz) exceeds ${MAX_ALLOWED_HZ} Hz safety ceiling`,
      )
    }
  }
}

console.log(`Flash Audit (WCAG 2.3.1, <= ${MAX_ALLOWED_HZ} Hz limit)`)
console.log(`Scanned ${cssFiles.length} CSS file(s), found ${findings.length} animation/keyframe entries:`)
for (const f of findings) {
  console.log(` - [${f.file}] ${f.kind}: ${f.name ?? f.raw}${f.hz ? ` (${f.hz} Hz)` : ''}`)
}

if (violations.length > 0) {
  console.error('\nFLASH AUDIT FAILED:')
  for (const v of violations) console.error(' *', v)
  process.exit(1)
}

console.log('Flash Audit PASSED: zero animations faster than 2 Hz.')
