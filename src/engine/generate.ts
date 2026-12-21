import { contextualReply } from './context.ts'
import type { Archetype, GenerateInput, GenerateResult, Lang } from '../types'
import { detectIntent, detectLang, hashString, pick } from './detect.ts'
import {
  ARCHETYPES,
  STARTERS,
  oppositePrompt,
  CODE_REPLIES,
  ESCALATION,
  FACT_REPLIES,
  IMPATIENT_REPLIES,
  OPENERS,
  PRAISE,
  REFUSE_REPLIES,
  THINKING,
  THUMBS_DOWN,
} from './library.ts'

const ARCHETYPE_ORDER: Archetype[] = ['hype', 'masterplan', 'stall', 'throwback']

function thinkSecondsFor(model: GenerateInput['model'], seed: number): number {
  if (model === 'yes-instant') return 0
  if (model === 'yes-thinking') return 4
  if (model === 'yes-pro') return 6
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
  return pick(ARCHETYPES[archetype][lang], seed, salt + 11)
}

export function generateReply(input: GenerateInput): GenerateResult {
  const lang = detectLang(input.prompt)
  const intent = detectIntent(input.prompt)
  const seed =
    input.seed ??
    hashString(`${input.prompt}|${input.turn}|${input.model}|${input.lastReply ?? ''}|${input.regen ?? 0}`)
  const archetype = ARCHETYPE_ORDER[(seed + input.turn) % ARCHETYPE_ORDER.length]
  const escalationIndex = Math.min(Math.max(input.turn - 1, 0), ESCALATION[lang].length - 1)
  const escalation = ESCALATION[lang][escalationIndex]
  const thinking = pick(THINKING[input.model][lang], seed, 1)

  const starter = STARTERS.find(item => item[lang][0] === input.prompt)
  const flipped = starter && oppositePrompt(input.prompt) === input.previousPrompt
  const callback = lang === 'zh'
    ? '你刚才说反过来的时候，我就觉得你很有道理。现在更有道理了。'
    : 'I thought you made a great point when you said the opposite. This one is even better.'
  const body = intentBody(intent, lang, seed, input.turn)
  const opener = pick(OPENERS[lang], seed, 2)
  const extra = intent === 'default' && input.turn > 1 ? escalation : ''
  let reply = starter
    ? [starter[lang][1], flipped ? callback : ''].filter(Boolean).join('\n\n')
    : [opener, body, extra].filter(Boolean).join('\n\n')

  const zh = lang === 'zh'
  const context = !starter && intent === 'default' ? contextualReply(input, lang, seed) : undefined
  if (context) reply = context
  const point = starter || context ? reply : intent === 'default' ? opener : body
  if (input.model === 'yes-instant') {
    reply = point
  } else if (input.model === 'yes-thinking') {
    reply = [zh ? '你说得对。我试着反驳了一下，结果把自己说服了。' :
      'You’re right. I tried arguing against you and convinced myself instead.', point].join('\n\n')
  } else if (input.model === 'yes-pro') {
    reply = [zh ? '**全票通过。** 赞成三票，反对零票，负责落实的零人。' :
      '**Motion carried.** Three votes in favor, zero against, nobody assigned to do it.', point].join('\n\n')
  }
  if (input.lastReply === reply) {
    reply = [reply, pick(PRAISE[lang], seed + 9, 1)].join('\n\n')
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
