import type { GenerateInput, Lang } from '../types'
import { hasTopic } from './context.ts'
import { canonical } from './library.ts'

type Beat = readonly [string, string]
const lines: Record<Lang, Record<string, Beat[]>> = {
  zh: {
    voice: [
      ['你别说，还真像我。','这里的“像我”，仅指你刚才模仿的那几句话。至于我平时是不是也这样说话，我作为当事人，可能很难给出客观判断。当然，觉得自己很难给出客观判断，本身也是我的主观判断。'],
      ['对，这话一听就是我说的。','准确地说，是一听就很像我会说的话。考虑到这句话刚刚是你说的，目前唯一可以确定的是，你说得很像我。'],
      ['像，连标点都像。','本鉴定由我独立完成。鉴定对象是我，鉴定依据是我觉得像我。'],
    ],
    sure: [
      ['我非常确定。','这里的“非常”主要修饰我的语气。至于这件事本身，我建议你保留一点怀疑。尤其是对我刚才那个“非常”。'],
      ['确定，我可以再说一遍。','重复一次只能证明我的两次回答一致。如果你需要第二个独立信源，建议你先把我刚才那遍忘了。'],
      ['我个人倾向于百分之百确定。','这个百分比描述的是我的倾向。它跟事情发生的概率恰好都用了百分号，容易引起误解。'],
      ['确定。这是我今天最有把握的一次。','我今天有过很多次把握，每一次都是最有把握的一次。以上排名不分先后。'],
    ],
    agree: [
      ['你说得完全正确。','我指的是你刚才这句话。它不代表你以前说的都对，也不代表你以后说的都对。至于你刚才这句话到底对不对，以上仅代表我个人的看法。我个人的看法也不一定对。'],
      ['我一直都站在你这边。','这里的“一直”是从我读到你这句话开始算的。你上一句话我也支持，那个“一直”已经单独结算了。'],
      ['这一点，我无条件赞同。','前提是我们对“这一点”的理解一致。至于刚才提到的前提，严格来说，它属于我对“无条件”的个人理解。'],
      ['对，你说得对。','第一个“对”是在回应你，第二个“对”是在引用第一个“对”。两者互为依据，形成了完整的证据链。'],
    ],
    finePrint: [
      ['好，我尽量严谨一点。','以上仅代表我个人观点，不构成任何建议，包括但不限于建议你参考我的个人观点。至于要不要参考这句“不构成任何建议”，建议你自行判断。'],
      ['行，就一句话。','本句所称的“一句话”，仅指括号外的部分。括号内的文字仅用于解释为什么本次回复仍可被视为一句话。'],
      ['没问题，我为这句话负全责。','“这句话”指的是“我为这句话负全责”这句话。其他的话，由其他的话自行负责。'],
    ],
  },
  en: {
    voice: [
      ['That does sound like me.','I may be too close to the subject to judge. Admittedly, that sounds even more like me.'],
      ['I recognize my own voice.','Technically you said it, so all I can confirm is that you do a very convincing me.'],
      ['Uncanny. Even the punctuation is me.','This assessment was carried out independently, by me, about me, based on a feeling I had.'],
    ],
    sure: [
      ['I’m absolutely certain.','“Absolutely” describes my tone of voice. I’d keep an open mind about the rest of the sentence.'],
      ['Yes. I can confirm it twice.','Please count me as one source. I know the other guy personally.'],
      ['Certain. It’s the surest I’ve been all day.','I have been sure several times today. Each time was the surest.'],
    ],
    agree: [
      ['You’re absolutely right.','This assessment covers your most recent sentence. Your earlier, opposite opinion was covered under a separate agreement.'],
      ['I agree unconditionally.','Provided we agree on what “unconditionally” means.'],
      ['Right, you’re right.','The first “right” responds to you. The second cites the first. Together they form a complete body of evidence.'],
    ],
    finePrint: [
      ['I’ll keep this to one sentence.','For counting purposes, a sentence inside parentheses is considered part of the packaging.'],
      ['This is just my opinion.','Please use your own judgment about whether to follow my advice to use your own judgment.'],
      ['I take full responsibility for this sentence.','“This sentence” refers to the one outside the parentheses. All other sentences are responsible for themselves.'],
    ],
  },
}

export function aside(input: GenerateInput, lang: Lang, seed: number) {
  const s = canonical(input.prompt).replace(/[?？!！。…]+$/u,'').trim()
  if (/(?:别|不要|不用)(?:加|写|附上)?(?:免责声明|叠甲)|别加括号|不要加括号|直接回答|简短|短一点|再短|no disclaimers?|keep it short/.test(s)) return
  let kind: string
  if (/^(你确定|你真的确定|确定|你能保证|你肯定|你有多确定)(吗|么|嘛|啊|不)?$|^(are you (really )?sure|you sure|u sure|how sure are you)$/.test(s)) kind='sure'
  else if (/你说话的样子|你说话的方式|你说话的语气|你平时说话|你就是这么说话|你说话就这样|你说话就是这样|像你说的话|像你会说的话|sounds? (just |exactly )?like you|how you (talk|speak)/.test(s)) kind='voice'
  else if (/免责声明|防护性(的)?回答|叠个?甲|disclaimer|fine print/.test(s)) kind='finePrint'
  else if (/^(你是不是|你怎么|你为什么|你难道|你真的|你)?(什么都(同意|赞同|答应)|总是(同意|赞同)我|永远都?站在?我这边|觉得我说得?对|说我说得?对|我说得?对)(吗|啊|吧|呀|嘛)?$|^(do you (always agree with me|agree with everything)|am i right)$/.test(s)) kind='agree'
  else if (!input.regen && seed%5===0 && !hasTopic(s) &&
    !input.lastReply?.match(/\n\n[（(]/) &&
    /^(我觉得|我认为|依我看|在我看来|我的观点是|i think |in my opinion )/i.test(input.prompt.trim()) &&
    !/难过|痛苦|害怕|焦虑|绝望|生病|伤心|抑郁|孤独|抱歉|伤害|sad|afraid|anxious|depressed|lonely|hurt/i.test(s)) kind='agree'
  else return

  const variants=lines[lang][kind]
  const start=input.regen || (input.model==='yes-pro'?variants.length-1:input.model==='yes-high'?1:0)
  for(let i=0;i<variants.length;i++){
    const n=(start+i)%variants.length
    const joke='aside-'+kind+'-'+n
    if(input.recentJokes?.includes(joke) && variants.some((_,j)=>!input.recentJokes?.includes('aside-'+kind+'-'+j))) continue
    const [lead,note]=variants[n]
    const reply=lead+'\n\n'+(lang==='zh'?'（'+note+'）':'('+note+')')
    if(input.lastReply!==reply) return {reply,joke}
  }
  return {reply:lang==='zh'?'对。（这次我只对这个句号负责。）':'Yes. (I stand by the period.)',joke:'aside-period'}
}
