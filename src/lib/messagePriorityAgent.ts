export type PriorityLevel = 'High' | 'Medium' | 'Low'

export type PriorityAnalysis = {
  priority: PriorityLevel
  score: number // 0..100
  confidence: number // 0..1
  reasons: string[]
  suggestions: Suggestion[]
  rewrite?: string
}

export type Suggestion = {
  id: string
  title: string
  detail: string
  impact: 'Clarity' | 'Urgency' | 'Actionability'
}

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

const normalize = (s: string) => s.trim().replace(/\s+/g, ' ')

const hasAny = (text: string, patterns: RegExp[]) =>
  patterns.some((p) => p.test(text))

const startsWithGreeting = (text: string) => /^(hi|hello|hey|dear)\b/i.test(text)

const endsWithPunctuation = (text: string) => /[.!?]\s*$/.test(text)

const containsPolite = (text: string) => /\bplease\b/i.test(text) || /\bthank(s| you)\b/i.test(text)

const hasActionRequest = (text: string) =>
  hasAny(text, [
    /\b(need|require|want|would like|please\s+can\s+you|can\s+you|could\s+you|would\s+you)\b/i,
    /\b(please\s+review|review|approve|confirm|send|share|update|fix|resolve|schedule|arrange|check|look\s+into|help)\b/i,
  ])

const hasDeadlineIntent = (text: string) =>
  hasAny(text, [
    /\b(deadline|due\s+date|by\s+\w+|by\s+(today|tomorrow|eod|cob|tonight))\b/i,
    /\b(eod|cob)\b/i,
    /\b(asap|urgent|immediately|right\s+away)\b/i,
    /\b(today|tomorrow|tonight)\b/i,
    /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
    /\b(within\s+\d+\s*(hour|hours|day|days))\b/i,
  ])

const hasContext = (text: string) =>
  hasAny(text, [
    /\b(link|url|attachment|attached|file|document|screenshot|error|issue|bug|stack\s*trace|log)\b/i,
    /\b(ticket|reference|ticket\s*#)\b/i,
  ])

const hasUrgentMarkers = (text: string) =>
  hasAny(text, [
    /\burgent\b/i,
    /\basap\b/i,
    /\bimmediately\b/i,
    /\bright\s+away\b/i,
    /\b(time[-\s]?critical|critical)\b/i,
    /\bnow\b/i,
    /\b(within\s+\d+\s*(hour|hours|day|days))\b/i,
  ])

const buildRewrite = (original: string, checks: Checks) => {
  const msg = normalize(original)
  let result = msg

  // Add a greeting if missing (but don’t rewrite heavily).
  if (!checks.hasGreeting) {
    result = `Hi there,\n\n${result}`
  }

  // Add polite framing if message looks like a request.
  if (checks.hasGreeting && !checks.hasPolite) {
    // Insert after greeting block.
    const firstBlockEnd = result.indexOf('\n\n')
    if (firstBlockEnd > -1) {
      result = `${result.slice(0, firstBlockEnd)}\n\nPlease ${result.slice(firstBlockEnd + 2)}`
    } else {
      result = `Please ${result}`
    }
  } else if (!checks.hasGreeting && !checks.hasPolite) {
    result = `Please ${result}`
  }

  // Ensure actionability.
  if (!checks.hasActionRequest) {
    result = `Can you please help with this request?\n\n${result}`
  }

  // Add deadline placeholder if missing.
  if (!checks.hasDeadlineIntent) {
    result = `${result}\n\nPlease share an update by EOD.`
  }

  // Add a closing if it feels like a business message.
  if (!/\bthanks?\b/i.test(result)) {
    result = `${result}\n\nThanks.`
  }

  return result
}

type Checks = {
  hasGreeting: boolean
  hasPolite: boolean
  hasActionRequest: boolean
  hasDeadlineIntent: boolean
  hasContext: boolean
  hasSufficientLength: boolean
  endsWithPunctuation: boolean
}

export function analyzeMessagePriority(message: string): PriorityAnalysis {
  const text = normalize(message)

  if (!text) {
    return {
      priority: 'Low',
      score: 0,
      confidence: 0.2,
      reasons: [],
      suggestions: [
        {
          id: 'empty',
          title: 'Type a message to analyze',
          detail: 'Add a sentence or two about what you need.',
          impact: 'Clarity',
        },
      ],
    }
  }

  const lower = text.toLowerCase()

  const urgent = hasUrgentMarkers(lower)
  const deadline = hasDeadlineIntent(lower)
  const action = hasActionRequest(text)
  const context = hasContext(lower)
  const polite = containsPolite(text)
  const punctuation = endsWithPunctuation(text)
  const sufficientLength = text.length >= 20

  const reasons: string[] = []
  const suggestions: Suggestion[] = []

  // Priority scoring.
  let score = 0
  if (urgent) {
    score += 65
    reasons.push('Contains urgent keywords (e.g., ASAP/urgent/immediately).')
  } else {
    reasons.push('No explicit urgent keywords found.')
  }
  if (deadline) {
    score += 20
    reasons.push('Mentions a deadline or time constraint.')
  }
  if (action) {
    score += 10
    reasons.push('Clearly indicates what action is needed.')
  }
  if (context) {
    score += 5
    reasons.push('Includes helpful context (link/file/ticket/error).')
  }
  if (polite) score += 3
  if (!punctuation) score -= 2

  // Soft penalty for very short messages that might be ambiguous.
  if (text.length < 12) score -= 8

  score = clamp(Math.round(score), 0, 100)

  const priority: PriorityLevel = score >= 60 ? 'High' : score >= 30 ? 'Medium' : 'Low'

  const hits = [urgent, deadline, action, context].filter(Boolean).length
  const confidence = clamp(0.35 + hits * 0.14 + score / 300, 0.25, 0.92)

  // Coach suggestions if message is not “proper”.
  const checks: Checks = {
    hasGreeting: startsWithGreeting(text),
    hasPolite: polite,
    hasActionRequest: action,
    hasDeadlineIntent: deadline,
    hasContext: context,
    hasSufficientLength: sufficientLength,
    endsWithPunctuation: punctuation,
  }

  if (!checks.hasGreeting) {
    suggestions.push({
      id: 'greeting',
      title: 'Add a greeting',
      detail: 'Start with “Hi” / “Hello” to make the message feel complete.',
      impact: 'Clarity',
    })
  }
  if (!checks.hasActionRequest) {
    suggestions.push({
      id: 'action',
      title: 'State the action clearly',
      detail: 'Tell the user what you need (review, approve, send, fix, confirm, etc.).',
      impact: 'Actionability',
    })
  }
  if (!checks.hasDeadlineIntent) {
    suggestions.push({
      id: 'deadline',
      title: 'Add a deadline or time',
      detail: 'Mention when you need it (e.g., “by EOD”, “by tomorrow”).',
      impact: 'Urgency',
    })
  }
  if (!checks.hasContext) {
    suggestions.push({
      id: 'context',
      title: 'Include relevant context',
      detail: 'Add link/file/ticket/error info so it’s easy to act quickly.',
      impact: 'Clarity',
    })
  }
  if (!checks.hasSufficientLength) {
    suggestions.push({
      id: 'length',
      title: 'Add a bit more detail',
      detail: 'Short messages can be hard to understand. Add 1–2 more sentences if needed.',
      impact: 'Clarity',
    })
  }
  if (!checks.endsWithPunctuation) {
    suggestions.push({
      id: 'punctuation',
      title: 'Finish with punctuation',
      detail: 'End the message with “.” or “?” to improve readability.',
      impact: 'Clarity',
    })
  }
  if (!checks.hasPolite) {
    suggestions.push({
      id: 'polite',
      title: 'Use polite wording',
      detail: 'Try “please” and a short closing like “Thanks”.',
      impact: 'Clarity',
    })
  }

  // If message is already “good”, still return suggestions only when something is missing.
  const shouldRewrite = suggestions.length >= 2
  const rewrite = shouldRewrite ? buildRewrite(text, checks) : undefined

  return {
    priority,
    score,
    confidence,
    reasons: reasons.slice(0, 4),
    suggestions: suggestions.slice(0, 6),
    rewrite,
  }
}

