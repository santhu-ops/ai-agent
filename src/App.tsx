import { useEffect, useMemo, useState } from 'react'
import { analyzeMessagePriority, type PriorityAnalysis } from './lib/messagePriorityAgent'

function SparklesIcon(props: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={props.className}>
      <path
        d="M12 2l1.2 4.6L18 8l-4.8 1.4L12 14l-1.2-4.6L6 8l4.8-1.4L12 2Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M19 13l.7 2.7L22 16.4l-2.3.7L19 20l-.7-2.9-2.3-.7 2.3-.7L19 13Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function PriorityBadge({ analysis }: { analysis: PriorityAnalysis }) {
  const { priority, score } = analysis

  const config = useMemo(() => {
    if (priority === 'High') {
      return {
        pill: 'bg-red-500/15 text-red-200 border-red-500/30',
        bar: 'from-red-500 to-rose-500',
        ring: 'ring-red-500/40',
        label: 'High Priority',
      }
    }
    if (priority === 'Medium') {
      return {
        pill: 'bg-amber-500/15 text-amber-200 border-amber-500/30',
        bar: 'from-amber-500 to-yellow-500',
        ring: 'ring-amber-500/35',
        label: 'Medium Priority',
      }
    }
    return {
      pill: 'bg-emerald-500/15 text-emerald-200 border-emerald-500/30',
      bar: 'from-emerald-500 to-teal-400',
      ring: 'ring-emerald-500/30',
      label: 'Low Priority',
    }
  }, [priority])

  return (
    <div className={`inline-flex items-center gap-3 rounded-2xl border px-4 py-3 ${config.pill} ${config.ring} ring-1`}>
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold">{config.label}</span>
        <span className="text-xs text-white/70">({score}/100)</span>
      </div>
    </div>
  )
}

function ImpactDot({ impact }: { impact: 'Clarity' | 'Urgency' | 'Actionability' }) {
  const cls =
    impact === 'Urgency'
      ? 'bg-amber-500/80'
      : impact === 'Actionability'
        ? 'bg-purple-500/80'
        : 'bg-cyan-500/80'

  return <span className={`inline-block h-2.5 w-2.5 rounded-full ${cls}`} aria-hidden="true" />
}

function formatPercent(n: number) {
  return `${Math.round(n * 100)}%`
}

const EXAMPLES: string[] = [
  'ASAP: Please review the attached report and share feedback by tomorrow.',
  'Hi team, I need help fixing the login error. The error screenshot is attached.',
  'Can you please confirm the meeting schedule? No worries if it is later today.',
  'We urgently need the updated invoice. Send it by EOD.',
]

export default function App() {
  const initialMessage = EXAMPLES[0]

  const [message, setMessage] = useState(initialMessage)
  const [analysis, setAnalysis] = useState<PriorityAnalysis | null>(() =>
    analyzeMessagePriority(initialMessage),
  )
  const [hasInteracted, setHasInteracted] = useState(true)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const runAnalysis = (text: string) => {
    setIsAnalyzing(true)
    // Simulate “agent thinking” for better presentation UX.
    window.setTimeout(() => {
      setAnalysis(analyzeMessagePriority(text))
      setIsAnalyzing(false)
    }, 250)
  }

  useEffect(() => {
    const handle = window.setTimeout(() => {
      if (!hasInteracted) return
      runAnalysis(message)
    }, 450)
    return () => window.clearTimeout(handle)
  }, [message, hasInteracted])

  const showCoach = hasInteracted && (analysis?.suggestions.length ?? 0) > 0

  const priority = analysis?.priority ?? 'Low'
  const priorityIsHigh = priority === 'High'

  const rewrite = analysis?.rewrite

  const applyRewrite = () => {
    if (!rewrite) return
    setMessage(rewrite)
    setToast('Applied AI rewrite to your message.')
    window.setTimeout(() => setToast(null), 2500)
  }

  const copyRewrite = async () => {
    if (!rewrite) return
    try {
      await navigator.clipboard.writeText(rewrite)
      setToast('Copied the improved message.')
    } catch {
      setToast('Copy failed in this browser. Select and copy manually.')
    }
    window.setTimeout(() => setToast(null), 2500)
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-neutral-950 text-neutral-100">
      <div className="absolute inset-0 bg-gradient-to-br from-purple-500/25 via-slate-950 to-cyan-400/10" />
      <div className="absolute -top-24 left-10 h-72 w-72 rounded-full bg-purple-500/20 blur-3xl animate-pulse" />
      <div className="absolute -bottom-24 right-10 h-72 w-72 rounded-full bg-cyan-400/15 blur-3xl animate-pulse" />
      <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(circle_at_10%_10%,rgba(255,255,255,0.15),transparent_45%),radial-gradient(circle_at_90%_30%,rgba(255,255,255,0.10),transparent_50%),radial-gradient(circle_at_50%_90%,rgba(255,255,255,0.12),transparent_55%)]" />

      <div className="relative mx-auto max-w-6xl px-4 py-10">
        <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/80">
              <SparklesIcon className="h-4 w-4 text-purple-300" />
              AI Coach for Message Priority
              {priorityIsHigh ? <span className="ml-1 text-red-200">• Urgent</span> : null}
            </div>

            <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
              Priority Ranking + Rewrite Suggestions
            </h1>
            <p className="mt-2 max-w-2xl text-white/70">
              Type a message. The agent scores urgency and shows helpful “missing pieces” suggestions in a pop-up panel.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 sm:min-w-[220px]">
            <div className="flex items-center justify-between">
              <p className="text-sm text-white/70">Agent Status</p>
              <span className={`text-xs ${isAnalyzing ? 'text-amber-200' : 'text-emerald-200'}`}>
                {isAnalyzing ? 'Thinking…' : 'Ready'}
              </span>
            </div>
            <div className="mt-3">
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-purple-400/70 to-cyan-400/70 transition-[width] duration-500"
                  style={{ width: `${analysis ? clamp((analysis.score / 100) * 100, 8, 100) : 8}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-white/60">Runs locally in your browser.</p>
            </div>
          </div>
        </header>

        <main className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-5 lg:items-start">
          <section className="lg:col-span-3">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold">Your Message</h2>
                  <p className="mt-1 text-sm text-white/70">Tip: add what you need + by when.</p>
                </div>

                <div className="hidden sm:flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMessage('')
                      setHasInteracted(true)
                      setToast('Cleared input.')
                      window.setTimeout(() => setToast(null), 1500)
                    }}
                    className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white/80 transition hover:bg-white/10"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <textarea
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value)
                  setHasInteracted(true)
                }}
                rows={7}
                placeholder="Type your message here…"
                className="mt-4 w-full resize-none rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white placeholder:text-white/40 outline-none ring-0 focus:border-purple-400/40 focus:ring-2 focus:ring-purple-400/20"
              />

              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-2">
                  {EXAMPLES.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => {
                        setMessage(ex)
                        setHasInteracted(true)
                      }}
                      className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/80 transition hover:bg-white/10"
                    >
                      Use example
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => runAnalysis(message)}
                    className="rounded-xl bg-gradient-to-r from-purple-500 to-cyan-400 px-4 py-2 text-sm font-semibold text-black transition hover:brightness-110"
                  >
                    Analyze
                  </button>
                </div>
              </div>
            </div>

            {/* Pop-up “Coach Suggestions” */}
            <div
              className={`mt-4 overflow-hidden rounded-3xl border border-white/10 bg-black/20 transition-all ${
                showCoach ? 'max-h-[520px] opacity-100' : 'max-h-0 opacity-0'
              }`}
            >
              {analysis ? (
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className="text-lg font-semibold">AI Coach Suggestions</h3>
                      <p className="mt-1 text-sm text-white/70">Improve clarity so others can act faster.</p>
                    </div>

                    {rewrite ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={applyRewrite}
                          className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-sm text-white/90 transition hover:bg-white/15"
                        >
                          Apply Fix
                        </button>
                        <button
                          type="button"
                          onClick={copyRewrite}
                          className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white/80 transition hover:bg-white/10"
                        >
                          Copy
                        </button>
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
                    {analysis.suggestions.map((s) => (
                      <div
                        key={s.id}
                        className="rounded-2xl border border-white/10 bg-white/5 p-4"
                      >
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          <ImpactDot impact={s.impact} />
                          {s.title}
                        </div>
                        <p className="mt-2 text-sm text-white/70">{s.detail}</p>
                      </div>
                    ))}
                  </div>

                  {rewrite ? (
                    <div className="mt-5 rounded-2xl border border-white/10 bg-black/30 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold">Suggested rewrite</p>
                        <span className="text-xs text-white/60">Based on missing pieces</span>
                      </div>
                      <pre className="mt-3 max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-white/5 p-3 text-xs text-white/85">
                        {rewrite}
                      </pre>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </section>

          <aside className="lg:col-span-2">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Priority Result</h2>
              <p className="mt-1 text-sm text-white/70">Ranked for urgency and actionability.</p>

              {analysis ? (
                <>
                  <div className="mt-4">
                    <PriorityBadge analysis={analysis} />
                  </div>

                  <div className="mt-5">
                    <div className="h-3 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${
                          analysis.priority === 'High'
                            ? 'from-red-500/90 to-rose-500/70'
                            : analysis.priority === 'Medium'
                              ? 'from-amber-500/90 to-yellow-500/70'
                              : 'from-emerald-500/90 to-teal-400/70'
                        } transition-[width] duration-500`}
                        style={{ width: `${analysis.score}%` }}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-white/60">
                      <span>Low</span>
                      <span>Medium</span>
                      <span>High</span>
                    </div>
                    <p className="mt-3 text-sm text-white/70">
                      Confidence: <span className="font-semibold text-white">{formatPercent(analysis.confidence)}</span>
                    </p>
                  </div>

                  <div className="mt-5">
                    <h3 className="text-sm font-semibold text-white/90">Why this priority?</h3>
                    {analysis.reasons.length ? (
                      <ul className="mt-3 space-y-2">
                        {analysis.reasons.map((r, idx) => (
                          <li key={`${idx}-${r}`} className="flex gap-2 text-sm text-white/70">
                            <span className="mt-1 h-2 w-2 flex-none rounded-full bg-white/20" />
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-sm text-white/60">Add more details to get better ranking.</p>
                    )}
                  </div>

                  <div className="mt-6 rounded-2xl border border-white/10 bg-black/25 p-4">
                    <p className="text-sm font-semibold">Make it useful for users</p>
                    <p className="mt-2 text-sm text-white/70">
                      Priority improves when your message includes: action, context (file/link), and deadline.
                    </p>
                  </div>
                </>
              ) : (
                <div className="mt-6 text-sm text-white/60">Type your message to see the priority.</div>
              )}
            </div>
          </aside>
        </main>

        <footer className="mt-10 text-xs text-white/50">
          Note: This is a local demo agent (React + Tailwind). No server calls are required.
        </footer>

        {/* Tiny toast */}
        {toast ? (
          <div className="pointer-events-none fixed bottom-6 left-1/2 z-50 w-[92%] max-w-lg -translate-x-1/2">
            <div className="rounded-2xl border border-white/10 bg-black/70 px-4 py-3 text-sm text-white/90 shadow-xl">
              {toast}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n))
}
