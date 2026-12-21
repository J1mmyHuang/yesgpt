import type { Archetype, GenerateInput, GenerateResult, Lang } from '../types'
import { detectIntent, detectLang, hashString, pick } from './detect.ts'
import {
  ARCHETYPES,
  CLOSERS,
  CODE_REPLIES,
  ESCALATION,
  FACT_REPLIES,
  IMPATIENT_REPLIES,
  MODEL_FLAVOR,
  OPENERS,
  PRAISE,
  REFUSE_REPLIES,
  THINKING,
  THUMBS_DOWN,
} from './library.ts'

const ARCHETYPE_ORDER: Archetype[] = ['hype', 'masterplan', 'stall', 'throwback']

function thinkSecondsFor(model: GenerateInput['model'], seed: number): number {
  if (model === 'yesgpt-mini') return 1 + (seed % 2)
  if (model === 'yesgpt-o3') return 5 + (seed % 4)
  return 3 + (seed % 3)
}

function intentBody(intent: GenerateResult['intent'], lang: Lang, seed: number, turn: number): string {
  const salt = turn + 3
  if (intent === 'code') return pick(CODE_REPLIES[lang], seed, salt)
  if (intent === 'impatient') return pick(IMPATIENT_REPLIES[lang], seed, salt)
  if (intent === 'refuse') return pick(REFUSE_REPLIES[lang], seed, salt)
  if (intent === 'facts') return pick(FACT_REPLIES[lang], seed, salt)
  const archetype = ARCHETYPE_ORDER[(seed + turn) % ARCHETYPE_ORDER.length]
  return ARCHETYPES[archetype][lang][(seed + turn) % ARCHETYPES[archetype][lang].length]
}

export function generateReply(input: GenerateInput): GenerateResult {
  const lang = detectLang(input.prompt)
  const intent = detectIntent(input.prompt)
  const seed = input.seed ?? hashString(`${input.prompt}|${input.turn}|${input.model}|${input.lastReply ?? ''}`)
  const archetype = ARCHETYPE_ORDER[(seed + input.turn) % ARCHETYPE_ORDER.length]
  const escalationIndex = Math.min(Math.max(input.turn - 1, 0), ESCALATION[lang].length - 1)
  const escalation = ESCALATION[lang][escalationIndex]
  const thinking = pick(THINKING[input.model][lang], seed, 1)

  const parts = [
    pick(OPENERS[lang], seed, 2),
    pick(PRAISE[lang], seed, 4),
    intentBody(intent, lang, seed, input.turn),
    escalation,
    pick(CLOSERS[lang], seed, 6),
    pick(MODEL_FLAVOR[input.model][lang], seed, 8),
  ].filter(Boolean)

  let reply = parts.join('\n\n')
  if (input.lastReply && reply === input.lastReply) {
    reply = `${reply}\n\n${pick(PRAISE[lang], seed + 9, 1)}`
  }

  return {
    lang,
    intent,
    archetype,
    thinking,
    reply,
    thinkSeconds: thinkSecondsFor(input.model, seed),
  }
}

export function thumbsDownMessage(lang: Lang, seed = Date.now()): string {
  return pick(THUMBS_DOWN[lang], seed, 1)
}
