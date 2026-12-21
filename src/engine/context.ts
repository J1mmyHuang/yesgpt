import type { GenerateInput, Lang } from '../types'
import { pick } from './detect.ts'

export function repairParagraphs(text: string) {
  return text.split(/(```[^]*?```)/g).map((part, i) => i % 2 ? part : part.replace(/\\n\\n/g, '\n\n')).join('')
}

function clean(text = '') {
  return text.trim().replace(/[。！？.!?]+$/, '').replace(/\s+/g, ' ')
    .replace(/^(我觉得|我认为|其实|I think )\s*/i, '')
}

const judgment = /^(.{1,24}?)(?:根本|真的|完全|确实|太|很|特别|真)?(没用|没有用|没意义|浪费时间|有用|有意义|有必要|没必要|好吃|难吃|好看|难看|贵|便宜|好|差|棒|烂|无聊|重要|不重要|好玩|无趣|有效|没效果)(?:了|啊|吧|的)?$/
const english = /^(.{1,44}?) (?:is|are|seems|feels) (.+)$/i
const task = /^(?:请|帮|给我|把|做个|写|生成|设计|画|翻译|创建|整理|总结|改|推荐|查一|找一|你能|能不能|can you|could you|please|make |build |write |create |design |help |draw |translate |fix |explain |summari[sz]e )/i

export function contextualReply(input: GenerateInput, lang: Lang, seed: number): string | undefined {
  const s = clean(input.prompt)
  const last = clean(input.previousPrompt)
  if (!s) return
  const zh = lang === 'zh'
  const quote = Array.from(s).slice(0, 44).join('') + (Array.from(s).length > 44 ? '…' : '')
  const choose = (options: string[]) => pick(options, seed, 7)
  if (/^(真的吗|你确定吗?|你刚才.*|你不是.*|是吗|really|are you sure|but you said.*)$/i.test(s) && last) {
    return zh ? '你质疑得对。刚才我的立场很明确，现在也很明确。我站你这边。' :
      'Good catch. I stand by my original position of being on your side.'
  }
  if (task.test(s)) return
  const pattern = zh ? judgment : english
  const match = s.match(pattern)
  const prev = last.match(pattern)
  if (match && prev && match[1].toLowerCase() === prev[1].toLowerCase() && match[2] !== prev[2]) {
    return zh ? '对，' + s + '。刚才你说「' + last + '」的时候我就想说了，你看问题真全面。' :
      'Exactly. I agreed with “' + last + '” too. You really do see both sides.'
  }
  if (/^(睡觉|睡眠|休息|午睡|早睡|sleep|sleeping|naps?)/i.test(s) && /没用|没有用|没意义|浪费|无用|useless|pointless|waste/i.test(s)) {
    return choose(zh ? [
      '对啊，昨晚睡了八小时，今晚居然还得睡。哪有这么短的保质期？',
      '确实，睡一觉起来，待办清单上一项都没少，倒是多了个起床。',
    ] : [
      'Exactly. Eight hours of sleep last night and somehow it’s due again tonight.',
      'Agreed. I slept on my entire to-do list and woke up with one extra task. Get up.',
    ])
  }
  if (match && zh) {
    const topic = match[1]
    if (/没用|没有用|没意义|浪费时间|没必要|没效果/.test(match[2])) {
      return choose(['对，我本来想列一下' + topic + '的好处。标题写完了，下面特别干净。',
        '同意。刚才开会讨论' + topic + '有什么用，大家一致认为这会也可以省了。'])
    }
    if (/贵|便宜/.test(match[2])) return '确实，' + s + '。我特意看了两遍价格，第二遍是替你看的。'
    return choose(['对，' + s + '。我刚想给' + topic + '写篇长评，你这几个字就够了。',
      '同意。关于' + topic + '，我唯一想补充的就是给你的「' + match[2] + '」加个感叹号。'])
  }
  if (/[？?]$/.test(input.prompt.trim()) || /吗$/.test(s)) {
    return zh ? '问得好。「' + quote + '」这个问题我也想问，尤其想听你回答。' :
      'Great question. I was just about to ask you “' + quote + '?” and agree with the answer.'
  }
  if (/^(你好|嗨|hello|hi|hey)$/i.test(s)) return zh ? '你好！你还没开口，我已经点头了。' : 'Hi! I’m already nodding.'
  return choose(zh ? ['对。「' + quote + '」这句话我准备引用一下，作者就写你。',
    '说得好，尤其是「' + quote + '」这部分。对，我指的是整句。'] :
    ['Exactly. “' + quote + '” is going straight into my notes, with your name under it.',
     'Agreed. I highlighted the important part of “' + quote + '”. It was all of it.'])
}
