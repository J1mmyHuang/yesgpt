import { aside } from './aside.ts'
import { contextualReply, support } from './context.ts'
import type { Archetype, GenerateInput, GenerateResult, Lang } from '../types'
import { detectIntent, detectLang, hashString, pick } from './detect.ts'
import {
  ARCHETYPES,
  starterFor,
  canonical,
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
  if (model === 'yes-thinking') return 4 + seed % 3
  if (model === 'yes-pro') return 8 + seed % 5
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
  const lang = /[a-z\u3400-\u9fff]/i.test(input.prompt) ? detectLang(input.prompt) :
    (input.previousPrompt && /[a-z\u3400-\u9fff]/i.test(input.previousPrompt)
      ? detectLang(input.previousPrompt) : input.locale ?? 'en')
  const safe = support(input.prompt,lang) ?? (input.previousPrompt && /^(真的|你确定吗?|确定吗?|are you sure|你真的确定吗|是的|对|怎么办|我该怎么办|想|嗯|是|yes|help|really|what now|how)[?？!！。]*$/i.test(input.prompt.trim()) ? support(input.previousPrompt,lang) : undefined)
  if (safe) return {lang, intent:'default', archetype:'hype', thinking:'', reply:safe, thinkSeconds:0, sensitive:true}
  const intent = detectIntent(input.prompt)
  const seed =
    input.seed ??
    hashString(`${input.prompt}|${input.turn}|${input.model}|${input.lastReply ?? ''}|${input.regen ?? 0}`)
  const archetype = ARCHETYPE_ORDER[(seed + input.turn) % ARCHETYPE_ORDER.length]
  const escalationIndex = Math.min(Math.max(input.turn - 1, 0), ESCALATION[lang].length - 1)
  const escalation = ESCALATION[lang][escalationIndex]
  const thinking = pick(THINKING[input.model][lang], seed, 1)

  const starter = starterFor(input.prompt,lang)
  const flipped = starter && [input.previousPrompt,...(input.history??[]).slice(-5).reverse()].find(p=>p && starterFor(p,lang)?.id.slice(0,-1)===starter.id.slice(0,-1))
  const callback = starter && flipped && starterFor(flipped,lang)?.id===starter.reverse
    ? lang==='zh' ? '刚才你说反过来的时候，我就觉得你很有道理。现在更有道理了。' :
      'I agreed when you said the opposite, too. This version is even better.'
    : ''
  const previous = input.previousPrompt ?? input.history?.at(-1)
  if (intent==='default' && !starter && !(previous && support(previous,lang))) {
    const beat=aside(input,lang,seed)
    if(beat) return {lang,intent,archetype,thinking,...beat,thinkSeconds:thinkSecondsFor(input.model,seed)}
  }
  const body = intentBody(intent, lang, seed, input.turn)
  const opener = pick(OPENERS[lang], seed, 2)
  const extra = intent === 'default' && input.turn > 1 ? escalation : ''
  let reply = starter
    ? [starter[lang][1], callback].filter(Boolean).join('\n\n')
    : [opener, body, extra].filter(Boolean).join('\n\n')

  const zh = lang === 'zh'
  const context = !starter && intent === 'default' ? contextualReply(input, lang, seed) : undefined
  if (context) reply = context
  const point = starter || context ? reply : intent === 'default' ? opener : body
  const prompts = input.history ?? (input.previousPrompt ? [input.previousPrompt] : [])
  const short = /^(再短|短一点|简短|shorter|briefly)/.test(canonical(input.prompt))
  const monday = /周一.*放假|monday.*off/i.test(input.prompt)
  const zhTask = ['收到。我先把“马上”写进了日历。','好，我已经给完成后的自己发了贺电。','行，文件名已经想好了，叫最终版。']
  const enTask = ['On it. I just scheduled “immediately”.','Yes. I’ve already sent future me a congratulations card.','Done naming the file. Final-final.']
  const core = intent==='default' && !starter && !context ? (zh?zhTask:enTask)[seed%3] : point
  if (input.model === 'yes-instant') reply = core
  else if (input.model === 'yes-thinking') {
    const intro = zh ? ['我试着站在反方想了一下。反方也在点头。','有一个疑点。你怎么又比我先想到了？','我把利弊列了两栏。两栏最后都签了你的名字。'] :
      ['The opposition has switched sides.','One question remains. How did you think of this first?','Both columns of my analysis voted for you.']
    reply = monday && context ? core : intro[seed%3]+'\n\n'+core
  } else if (input.model === 'yes-pro') {
    const heading = zh ? ['**决议通过。** 三票赞成，执行人待定。','**会议纪要** · 唯一议程是确认你说得对。','**审议结果** · 全体起立鼓掌。'] :
      ['**Motion carried.** Three votes in favor. Nobody assigned.','**Minutes** · Your opinion was adopted by acclamation.','**Verdict** · Unanimous applause.']
    reply = monday && context ? core : heading[seed%3]+'\n\n'+core
  }
  if(short && context) reply=context
  const key = hashString(core).toString(36)
  let joke=key
  if (input.regen || (input.recentJokes??[]).includes(key) || input.lastReply===reply) {
    const topic = Array.from(input.prompt.trim().replace(/[\x60*\n\r]/g,' ')).slice(0,22).join('')
    const alternatives = zh ? [
      '反方读到「'+topic+'」就把辩论稿折成纸飞机了。',
      '我试着挑毛病。唯一能挑的就是掌声慢了半拍。',
      '关于「'+topic+'」，我申请把投票改成点头。手有点忙，在鼓掌。',
      '刚才那票是我投的。这一票是我良心投的。',
      '已经把「'+topic+'」写进会议纪要了。会议还没开始。',
      pick(PRAISE.zh,seed,1),
    ] : [
      'The opposition folded its notes into a paper plane at “'+topic+'”.',
      'My only criticism is that the applause started a beat late.',
      'I vote with a nod. Both hands are busy applauding.',
      'I voted last time. This time my conscience did.',
      '“'+topic+'” made it into the minutes before the meeting started.',
      pick(PRAISE.en,seed,1),
    ]
    if (/奶茶|加冰|去冰|milk tea|boba/i.test(input.prompt)) alternatives.unshift(zh?'我问了吸管。它说不管怎么点，它都站你这杯。':'The straw is taking your side of the cup.')
    if (/开会|会议|meeting/i.test(input.prompt)) alternatives.unshift(zh?'这条建议当场通过，连静音的人都点了头。':'Even the people on mute nodded.')
    if (/睡觉|睡眠|sleep/i.test(input.prompt)) alternatives.unshift(zh?'连枕头都点头了。它平时只负责接住你的头。':'Even your pillow nodded.')
    const index = (input.regen ?? 0)===1 ? 0 : (input.regen ?? 0)+prompts.length
    for(let i=0;i<alternatives.length;i++){
      const next=alternatives[(index+i)%alternatives.length]
      const nextId=hashString(next).toString(36)
      if(next===input.lastReply || input.recentJokes?.includes(nextId)) continue
      reply=next
      joke=nextId
      break
    }
  }
  return {
    lang, joke,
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
