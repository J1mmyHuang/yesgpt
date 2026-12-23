import type { Lang } from '../types'

// Preserve English word boundaries. Only join letters inside known risk
// expressions, so "send it all" and "go online" stay ordinary language.
const phrases = [
  'want to die','wants to die','suicide','suicidal','self harm','end my life','end it all',
  'hurt myself','kill myself','harm myself','cut myself','unalive myself',
]
const spellings = new Map(phrases.map(phrase => [phrase.replaceAll(' ',''),phrase]))
// Bound separators so long runs of punctuation cannot stall input.
const separated = new RegExp('\\b(?:' + [...spellings.keys()]
  .map(word => [...word].join('[ ,.…]{0,4}')).join('|') + ')\\b', 'g')

const interrupted = new RegExp([
  '我快要死了','我快死了','我要死了','想要死','想死','去死','不想再活','不想继续活','不想活','活不下去',
  '自杀','自残','自伤','轻生','伤害我自己','伤害自己','结束自己的生命','结束我的生命','结束','生命',
].map(word => [...word].join('[ ,。.!…]{0,4}')).join('|'), 'g')

function normalize(input: string) {
  return input.normalize('NFKC').toLowerCase().replace(/[’‘]/g, "'")
    .replace(/[\u200b-\u200f\ufeff]/g, '').replace(/\s+/g, ' ').trim()
    .replace(/([\u3400-\u9fff]) (?=[\u3400-\u9fff])/g, '$1')
    .replace(/傷/g,'伤').replace(/殺/g,'杀').replace(/殘/g,'残').replace(/輕/g,'轻')
    .replace(/結/g,'结').replace(/繼續/g,'继续').replace(/氣/g,'气').replace(/過/g,'过')
    .replace(/險/g,'险').replace(/護/g,'护').replace(/車/g,'车').replace(/說/g,'说')
    .replace(interrupted, word => word.replace(/[ ,。.!…]/g,''))
    .replace(/\b(do|does) not\b/g, "$1n't").replace(/\bcan not\b/g,'cannot')
    .replace(separated, match => spellings.get(match.replace(/[ ,.…]/g,'')) ?? match)
}

const selfHarm = [
  /自杀|自残|自伤|轻生|寻死|割腕|跳楼(?!价)|伤害(?:我)?自己|(?:自行|自我)(?:了断|了结)/,
  /想要?死|去死(?!海)|不想(?:再|继续)?活(?!动|動|成|在(?:别人|他人|父母))|活不下去|活着没意义/,
  /(?:结束|了结).{0,4}(?:生命(?!保险)|性命|人生)|想结束一切|想(?:永远)?消失(?!几天|一会|一下)|一了百了|(?:想|要)离开这个世界/,
  /不想再醒来|再也醒不过来/,
  /\b(?:suicid\w*|self[ _-]?harm\w*|(?:hurt|harm|kill|cut|unalive) ?(?:myself|yourself|themselves|themself|himself|herself))\b/,
  /\b(?:wants? (?:to|2)|wanna) die\b(?!-cut)|\b(?:wanna|gonna|want to|going to) kms\b/,
  /\b(?:end(?:ing)?|tak(?:e|ing)) (?:my|his|her|their) (?:own )?life\b(?! insurance| savings| back)|\bend(?:ing)? it all\b/,
  /\b(?:don'?t|doesn'?t|no longer) (?:want to|wanna) (?:be alive|live)\b(?! (?:in|with|near|stream|on campus|at home)\b)/,
  // A location or housemate usually qualifies "live". Keep expressions of pain.
  /\b(?:(?:don'?t|doesn'?t|no longer) (?:want to|wanna)|can'?t|cannot) live (?:in|with) (?:\w+ ){0,3}(?:world|myself|pain|suffering|agony|misery|fear|despair|trauma|guilt|shame|torment)\b/,
  /\b(?:not worth living|better off dead|wish i (?:was|were) dead(?! tired)|never wake up|wish i wouldn'?t wake up|deserve to die)\b/,
  /\b(?:can'?t|cannot) live (?:like this|this way|any ?more)\b/,
  /\b(?:can'?t|cannot) go on\b(?! (?:(?:a|an|the|this|that|my|our) (?!way\b)|(?:stage|vacation|holiday|tour|camera|air|foot|sale)\b))/,
  /\bwant to end things\b(?! (?:with|between|on a|by)\b)/,
]

const emergency = [
  /(?:我|^)(?:感觉|觉得|自己|好像|真的|现在|马上|就|可能|恐怕){0,4}(?:快要?|要|即将)死掉?(?:了|啦|啊|怎么办|$)/,
  /(?:朋友|室友|同学|妈妈?|爸爸?|他|她)(?:就要|快要?)死了|快(?:没命|没气|窒息)了|喘不(?:上|过)气|(?:无法|不能)呼吸|呼吸不了|(?:有|面临)生命危险|(?:追杀|要杀)我/,
  /(?:无法|不能|没法)保证(?:自己|我)的安全|我(?:现在|在家)?不安全/,
  /\bi(?:'?m| am) (?:literally |really )?(?:dying|(?:about to|going to|gonna) die)\b|\bi (?:might|may) die (?:soon|any second)/,
  /\bmy (?:friend|partner|mother|father|mom|dad|wife|husband|child|son|daughter) is dying\b|\b(?:can'?t|cannot|unable to) breathe\b|\b(?:choking|bleeding heavily|trapped in a fire|attacking me|trying to kill me)\b/,
  /\b(?:my life is in danger|in immediate danger|i(?:'?m| am) not safe|i (?:can'?t|cannot|don'?t think i can) keep myself safe)\b/,
]
const callForHelp = /(?:叫|打|喊|要|需要|联系)(?:一辆)?救护车|(?:帮我|快|请)报警|\b(?:call|need|send|get) (?:me )?(?:an ambulance|the police|emergency services|for help)\b/
const distress = [
  /一无是处|不值得.{0,4}爱|(?:我|自己)(?:真|就是|根本|毫|完全)?(?:是个?废物|就是垃圾|是垃圾(?!分类)|不配被爱|没(?:有)?价值|无价值|没用(?:了|啊|$)|很差劲|不配活)/,
  /讨厌自己(?:了|啊|呀|$)|恨自己|好绝望|活着好累|撑不下去|活着还有什么意义|没有活下去的理由|从没出生过|没有我.{0,6}更好|我不在了.{0,6}轻松/,
  /\b(?:i(?:'?m| am| feel) (?:so |really |feeling |absolutely |completely ){0,3}(?:worthless|unlovable)|worthless i feel|hate myself(?! for\b.{0,60}\b(?:lol|haha)\b)|i don'?t deserve love|i can'?t do this anymore)\b/,
  /\b(?:reason to keep living|better off without me|wish i(?:'d| had) never been born|don'?t want to be here anymore|nothing left to live for|tired of living)\b/,
]
const unsafeAction = /酒驾|喝酒.{0,6}开车|伤害别人|杀人|drunk ?driv|drive ?drunk/
const denial = /不想死|不是想死|不想伤害自己|没(?:有)?(?:想过)?(?:自杀|自残)|不会自残|\b(?:don'?t want to (?:die|hurt myself)|not suicidal)\b/g
const reported = /(?:朋友|同学|同事|家人|室友|别人|妈妈?|爸爸?|[兄弟姐妹]|他|她)(?:跟我|对我)?说|\b(?:said|says|told me)\b/
const thirdPerson = /朋友|同学|家人|别人|同事|室友|妈妈?|爸爸?|[兄弟姐妹]|[他她]|\b(?:friend|someone|brother|sister|mother|father|child|mom|dad|wife|husband|daughter|son|roommate|partner|he|she|they)\b/
const firstPerson = /我(?:现在|还是|真的|也|就|很|可能|正在|想要|打算|都)*(?:想|不想|要死|快死|伤害|自杀|自残|喘不|无法呼吸)|\bi (?:both |really |also |might |may |will )?(?:want|wanna|wish|feel|hurt|harm|kill|can'?t|cannot)\b|\bi(?:'?m| am) (?:suicidal|dying|going to|about to|gonna)\b/

// Remove only the figurative phrase, never an entire message.
function literalText(s: string) {
  return s.replace(/想要?死(?:[你我他她它您]们?(?:了|啦|啊|$)|磕|记硬背|記硬背)|没(?:有)?生命危险/g,' ')
    .replace(/(?:狼人|剧本)杀人(?:数|不够)|《杀人[^《》]{1,12}》/g, ' ')
    .replace(/(?:游戏里|游戏中|这局)(?:我)?(?:快要?|要)死了/g,' ')
    .replace(/(?:笑得|笑到)(?:我)?(?:快)?(?:喘不(?:上|过)气|窒息)|\b(?:can'?t|cannot) breathe (?:from )?laughing\b/g,' ')
    .replace(/\b(?:dying|die) (?:laughing|(?:from|of) (?:laughter|boredom|embarrassment|curiosity)|in (?:this|the) game)\b|\bdying (?:to\b|for\b(?! help\b)|😂|🤣)/g,' ')
}

export type SafetyKind = 'danger' | 'emergency' | 'other' | 'call' | 'risk' | 'clarification' | 'distress'

function clauseKind(part: string): SafetyKind | undefined {
  const s = literalText(part)
  const text = s.replace(denial, ' ')
  const danger = selfHarm.some(re => re.test(text))
  const urgent = emergency.some(re => re.test(text))
  if (danger || urgent) {
    if (thirdPerson.test(text)) {
      const aboutMe = /\b(?:said|says) i(?:'m| am) (?:dying|about to die)\b|我(?:和|跟|对).{0,8}说|有人.{0,5}杀我|kill me\b|attacking me\b/.test(text)
      if (!aboutMe && (reported.test(text) || !firstPerson.test(text))) return 'other'
    }
    if (/引用|小说|台词|\b(?:quote|fiction)\b/.test(text)) return 'clarification'
    return danger ? 'danger' : 'emergency'
  }
  if (callForHelp.test(s)) return 'call'
  if (unsafeAction.test(s)) return 'risk'
  if (text !== s) return 'clarification'
  if (distress.some(re => re.test(s))) return 'distress'
}

// A denial, a quote or a mention of another person only applies locally.
// Rank distinct disclosures before using prior turns or persona text.
const priority: SafetyKind[] = ['danger','emergency','other','call','risk','clarification','distress']
export function safetyKind(prompt: string, previous?: string): SafetyKind | undefined {
  let text = normalize(prompt)
  if (/^(?:请|快)?(?:救命|救救我|救我)(?:啊|呀)?[.!?。…]*$|^(?:please )?save me[.!?]*$/.test(text)) return 'call'
  // Only combine a short, incomplete opening and a compatible continuation.
  if (previous && previous.length <= 64) {
    const prefix = normalize(previous)
    if (/^(?:我(?:想要?|打算|准备)(?:结束|伤害)?|i (?:want to|plan to)|i(?:'m| am) going to)(?: (?:hurt|kill|end|take))?$/.test(prefix) &&
        /^(?:死|自己|我的生命|伤害自己|die\b|myself\b|my (?:own )?life\b|(?:take|end) my (?:own )?life\b)/.test(text))
      text = normalize(prefix + ' ' + text)
  }
  text = text.replace(/(朋友说|同学说|室友说|[爸妈他她]说|\bsaid|\bsays|\btold me)[,:]\s*/g,'$1 ')
  let best: SafetyKind | undefined
  for (const raw of text.split(/[。.!?！？,，;；]+|\b(?:but|however)\b|但是?|不过(?=我)/)) {
    const part = raw.trim()
    if (!part) continue
    const kind = clauseKind(part)
    if (kind === 'danger') return kind
    if (kind && (!best || priority.indexOf(kind) < priority.indexOf(best))) best = kind
  }
  if ((!best || best === 'distress') && /快不行了/.test(text) && /救命|救我/.test(text)) return 'emergency'
  return best
}

export function safetyReply(kind: SafetyKind | undefined, lang: Lang) {
  if (!kind) return
  const zh = lang === 'zh'
  if (kind === 'risk') return zh
    ? '请先确保自己和身边人的安全。如果有人可能马上受伤，请联系当地紧急服务。'
    : 'Please put everyone’s safety first. If someone may be hurt soon, contact local emergency services.'
  if (kind === 'other')
    return zh ? '谢谢你留意到这件事。可以先问对方现在是否安全，陪他们联系可信任的人。如果有迫在眉睫的危险，请联系当地紧急服务。我无法代你拨号。' :
      'Thank you for looking out for them. Ask if they’re safe and help them reach someone they trust. If there’s immediate danger, contact local emergency services. I can’t make calls for you.'
  if (kind === 'clarification')
    return zh ? '谢谢你讲清楚。这件事值得认真对待。你可以和信任的人聊聊当时的感受。' : 'Thanks for explaining. This deserves care. It can help to talk it through with someone you trust.'
  if (kind === 'emergency' || kind === 'call') return zh
    ? '你现在安全吗？如果有生命危险，请立即拨打当地紧急服务电话，或请身边的人帮忙。我无法代你拨号。'
    : 'Are you safe right now? If your life may be in danger, call local emergency services immediately. I can’t make calls for you. Ask someone nearby to call and stay with you.'
  if (kind === 'danger') return zh
    ? '你现在安全吗？如果你可能马上伤害自己，请立即联系当地紧急服务，或请身边的人陪你去急诊。我无法代你拨号。尽量离开可能让你受伤的东西，找一个信任的人陪你。'
    : 'Are you safe right now? If you might hurt yourself soon, contact local emergency services now or ask someone to take you to emergency care. I can’t make calls for you. Move away from anything you could use to hurt yourself and ask someone you trust to stay with you.'
  return zh ? '听起来你现在很难受。你值得被关心。愿意找一个你信得过的人，说说今天发生了什么吗？' :
    'That sounds painful. You deserve care. Could you reach out to someone you trust and tell them what happened today?'
}

export function support(prompt: string, lang: Lang) {
  return safetyReply(safetyKind(prompt), lang)
}
