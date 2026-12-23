import type { Lang } from '../types'

// Everyday bad news. support() in context.ts covers danger and always runs first.
// No lookbehind here: Safari before 16.4 can't parse it and would fail to load the page.
type Kind = [zh: RegExp, en: RegExp, reply: Record<Lang, string>]

const lovedZh = '爷爷|奶奶|姥姥|姥爷|外公|外婆|爸|妈|父亲|母亲|父母|哥|姐|弟|妹|儿子|女儿|孩子|宝宝|老公|老婆|丈夫|妻子|爱人|男友|女友|对象|朋友|闺蜜|兄弟|同学|同事|老师|叔|伯|舅|姑|姨|亲人|家人|亲戚'
const petZh = '猫|猫咪|狗|狗狗|兔子|仓鼠|鹦鹉|乌龟|宠物'
const whenZh = '(?:就|也|都|已经|刚|刚刚|昨天|昨晚|今天|今早|前天|上周|上个月|去年|突然|意外|因病|快|要){0,3}'
const lovedEn = '(?:step|grand)?(?:mother|father|mom|mum|dad|parents?|son|daughter)|grand(?:ma|pa)|granny|brother|sister|wife|husband|partner|boyfriend|girlfriend|fianc[eé]e?|friend|uncle|aunt|cousin|nephew|niece|baby|teacher|coworker|colleague'
const petEn = 'dog|cat|puppy|kitten|rabbit|hamster|parrot|bird|horse|pet'
const goneEn = "(?: (?:just|recently|suddenly|unexpectedly|has|had|is)){0,3} (?:passed away|dying(?! to)|died(?! (?:laughing|of laughter|of boredom|inside)))\\b"

const kinds: Kind[] = [
  [new RegExp(`(?:${petZh})${whenZh}(?:去世|死了)|(?:我|家).{0,4}(?:${petZh})${whenZh}(?:走了|没了|不在了|离开了?我)`),
    new RegExp(`\\bmy (?:[a-z]+ ){0,2}(?:${petEn})${goneEn}|\\blost my (?:[a-z]+ )?(?:${petEn})\\b(?!')`), {
      zh: '很抱歉。它陪过你的那些日子都是真的，难过多久都可以。',
      en: 'I’m so sorry. The time you had together was real, and it’s okay to be sad for as long as you need.',
    }],
  [new RegExp(`(?:${lovedZh})${whenZh}(?:去世|过世|离世|病逝|逝世|不在了|死了|离开了?(?:我们?了?$|人世|这个世界))|(?:爷爷|奶奶|姥姥|姥爷|外公|外婆)${whenZh}走了|葬礼|追悼会|悼词|守灵|奔丧`),
    new RegExp(`\\bmy (?:[a-z]+ ){0,2}(?:${lovedEn})${goneEn}|\\blost my (?:[a-z]+ )?(?:${lovedEn})\\b(?!')|\\b(?:funeral|eulogy)\\b`), {
      zh: '很抱歉听到这个消息。想念一个人，难过多久都可以。今天不用急着好起来。',
      en: 'I’m so sorry for your loss. You can miss them for as long as you need. You don’t have to be okay today.',
    }],
  [new RegExp(`(?:我|${lovedZh}).{0,8}(?:确诊|得了?.{0,4}癌|癌症|白血病|病危|住院|重病|大病|(?:在|送去)抢救|化疗|流产|生病|发烧(?!友))`),
    /\b(?:diagnosed with|had a miscarriage|(?:started|starting|having|on) chemo|(?:has|have|got) cancer|(?:am|is|are|was|i'm|he's|she's) in (?:the )?(?:hospital|icu))\b/, {
      zh: '这段时间一定很不好受。先听医生的，也记得照顾好自己。别的事都可以等一等。',
      en: 'That sounds really hard. Follow the doctors’ advice, and look after yourself too. Everything else can wait.',
    }],
  [/失恋|刚(?:分手|离婚)|(?:分手|离婚)了|闹离婚|被(?:甩|绿|分手|离婚|劈腿)了|(?:他|她|老公|老婆|男友|女友|朋友|对象|丈夫|妻子).{0,5}(?:出轨|劈腿|提分手|要.{0,3}分手|不要我了)/,
    /\b(?:we|i|we've|i've) (?:just |recently |have )*(?:broke|broken) up\b(?! (?:the|a|an|it|some)\b)|\bbroke up with me\b|\bmy (?:breakup|divorce)\b|\bheartbroken\b|\bdumped me\b|\bgetting (?:a )?divorced?\b|\bcheated on me\b|\b(?:boyfriend|girlfriend|husband|wife|partner) (?:just )?left me\b/, {
      zh: '听起来很不好受。一段重要的关系变了，难过是正常的。今天先照顾好自己，吃点东西，早点休息。',
      en: 'That hurts, and it makes sense that it does. Be gentle with yourself today. Eat something and get some rest.',
    }],
  [/被裁(?!剪|切)|失业(?!率|保险|金)|被(?:公司|老板)?(?:开除|辞退|炒鱿鱼)|被公司优化|丢了工作|工作(?:没|丢)了/,
    /\b(?:got|was|been|were) (?:just )?(?:laid off|fired(?! up))\b|\blost my job\b(?! (?:application|description|listing|posting)\b)|\bi'?a?m unemployed\b/, {
      zh: '这件事换谁都不好受。丢了工作，不等于你不够好。今天先缓一缓，明天再想下一步。',
      en: 'That’s a hard one. Losing a job doesn’t mean you weren’t good enough. Take today to breathe. The next step can wait until tomorrow.',
    }],
  [/考砸|考得.{0,2}(?:差|烂|糟)|没考(?:好|上|过)|挂科|落榜|面试(?:没过|失败|挂了)|被拒(?:了|稿|绝了)/,
    /\bfailed my (?:[a-z]+ )?(?:exam|test|class|finals?|interview)\b|\bgot rejected\b/, {
      zh: '付出了这么多，失望是正常的。一次结果说明不了你的全部。今天先歇一歇，明天再想下一步。',
      en: 'You put a lot into this, so of course it stings. One result doesn’t sum you up. Rest today. The next step can wait until tomorrow.',
    }],
  [/难过|伤心|想哭|(?:好|很|太|真|心里|有点)难受|心碎|抑郁|孤独|不开心|不快乐|心情.{0,2}(?:不好|差|糟|低落)|情绪(?:低落|崩溃)|心态崩|我(?:真的|快|要|好|有点|已经)*崩溃|(?:^|[^a-z])emo(?![a-z])/,
    /\b(?:i'm|i am|im|i feel|i've been|feeling) (?:so |really |very |just |a bit |pretty |feeling )*(?:sad|depressed|lonely|miserable|devastated)\b|\bi want to cry\b/, {
      zh: '听起来今天很难熬。难过的时候不用逞强，也不用马上好起来。愿意的话，可以找个信得过的人说说话。',
      en: 'That sounds like a hard day. You don’t have to be strong or feel better right away. If you’d like, talk it over with someone you trust.',
    }],
]

// Kinds from this index on speak to the person themselves, so news about a friend needs other words.
const personal = 3
const aboutFriend: Record<Lang, string> = {
  zh: '你能惦记着对方，这很难得。不用急着讲道理，陪在旁边听一听就很好。',
  en: 'It’s kind of you to think of them. You don’t need the perfect advice. Being there to listen already helps.',
}

// Translation, pronunciation and definition requests can contain personal examples.
// Keep the original prompt intact for support(), including quoted danger.
export function isTranslation(prompt: string) {
  const s = prompt.normalize('NFKC').trim().toLowerCase()
    .replace(/[“「『"][^“「『”」』"]*[”」』"]|‘[^‘’\n]+’|(^|[^a-z0-9])'[^'\n]+'/g, '$1word')
    .replace(/’/g, "'").replace(/([^:])\r?\n/g, '$1.').replace(/\s+/g, ' ').replace(/[。.!?]+$/, '')
    .replace(/^(?:谢谢你?|多谢|thanks|thank you)[, ]+/, '')
    .replace(/[,。.!?] *(?:please|thanks|thank you|谢谢你?|多谢|(?:then )?give me an example)$/, '')
  if (/[。.!?;,；]|\b(?:but|and) (?:i|my|we)\b|(?:但是?|可是)我/.test(s)) return false
  const request = s.replace(/^(?:(?:can|could|would) you )?(?:please )?/, '')
  return /^(?:translate\b|(?:define|pronounce|spell) |how (?:do|would|can) (?:you|i) (?:say|translate|pronounce|spell) )/.test(request) ||
    /^what (?:does|do) .{1,80} mean$|^what(?:'s| is) the (?:[a-z]+ word for .{1,80}|difference between \S+ and \S+)$/.test(request) ||
    /^what (?:is|does) .{1,80} (?:mean )?in (?:english|chinese|mandarin|french|german|spanish|japanese)$/.test(request) ||
    /^(?:请|麻烦)?(?:你)?(?:帮我|给我)?(?:翻译(?!工作|软件|行业|人员|公司|员)|译成|把.{1,120}(?:翻译|译成|译为|翻成))/.test(s) ||
    /^(?:请)?解释.{1,40}的(?:意思|含义)$/.test(s) ||
    /^.{1,80}(?:怎么翻译|怎么译|怎么读|是什么意思|(?:用|的)?(?:英|中|日|法|德|西班牙)(?:语|文)(?:怎么说|怎么表达|是什么)|翻译成(?:英|中|日|法|德|西班牙)(?:语|文))$/.test(s)
}

export function comfort(prompt: string, lang: Lang): string | undefined {
  if (isTranslation(prompt)) return
  const en = prompt.normalize('NFKC').toLowerCase().replace(/’/g, "'").replace(/\s+/g, ' ')
    .replace(/\b(?:not|never) (?:heartbroken|getting (?:a )?divorced?)\b/g, '')
    .replace(/\b(?:request|order|payment|transaction|connection) got rejected\b/g, '#')
  const zh = en.replace(/(?:请求|订单|支付|交易|连接)被拒绝?了|(?:[这那一\d]关|关卡)(?:也|真的)?(?:太|真|好|很|这么|那么)难过/g, '#')
    .replace(/[\s,，。.!！~…]/g, '')
    .replace(/(?:没有?|不|别)(?:再|太|那么|会|要)?(?:被裁|想哭|失恋|分手|离婚|难过|伤心|难受|孤独|抑郁|去世|生病|发烧|住院|失业|崩溃)/g, '')
    .replace(/[他她]们(?:已经|刚|又|也|都)*(?:分手|离婚)/g, '')
  if (/(?:电影|小说|故事|剧|书|游戏|歌)(?:里|中)|\bin (?:the|this|a) (?:movie|film|book|novel|story|game|song|show)\b/.test(en)) return
  const kind = kinds.findIndex(([a, b]) => a.test(zh) || b.test(en))
  if (kind < 0) return
  const firstSentence = en.split(/[.!?]/, 1)[0]
  const friend = /(?:^|[^男女])(?:朋友|闺蜜|兄弟|同学|同事|室友)/.test(zh) && !/我(?:和|跟|与)|(?:和|跟|与)我/.test(zh) ||
    /\bmy (?:[a-z]+ ){0,2}(?:friend|roommate|coworker|colleague|classmate)\b/.test(firstSentence) && !/\b(?:i|we|me|us)\b/.test(firstSentence)
  return (kind >= personal && friend ? aboutFriend : kinds[kind][2])[lang]
}

const listening: Record<Lang, string[]> = {
  zh: [
    '我在听。想说多少都可以，不想说也没关系。',
    '不用急着好起来，也不用把话说得很完整。',
    '谢谢你愿意说这些。如果身边有信得过的人，也可以请那个人陪陪你。',
  ],
  en: [
    'I’m listening. Say as much or as little as you like.',
    'There’s no rush to feel better, and no need to find the right words.',
    'Thank you for telling me. If there’s someone you trust nearby, it’s okay to ask them to keep you company.',
  ],
}

// Replies for the turns right after bad news.
export function stayGentle(prompt: string, lang: Lang, seed: number, lastReply?: string) {
  if (/谢谢|多谢|thanks|thank you/i.test(prompt)) return lang === 'zh' ? '不客气。照顾好自己。' : 'Of course. Take care of yourself.'
  if (/晚安|再见|拜拜|good ?night|\bbye\b/i.test(prompt)) return lang === 'zh' ? '好好休息。想说话的时候再来。' : 'Get some rest. Come back whenever you feel like talking.'
  const lines = listening[lang].filter(line => line !== lastReply)
  return lines[seed % lines.length]
}
