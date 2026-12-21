import type { Archetype, Lang, ModelId } from '../types'

export const MODELS = [
  { id: 'yes-instant' as const, name: 'YesGPT 6.3 Astra Instant', tag: 'Instant',
    blurb: { zh: '话音未落，已经点头。', en: 'Agrees before you finish.' } },
  { id: 'yes-high' as const, name: 'YesGPT 6.3 Astra High', tag: 'High',
    blurb: { zh: '从正反两面论证你是对的。', en: 'Checks both sides. Takes yours.' } },
  { id: 'yes-pro' as const, name: 'YesGPT 6.3 Astra Pro', tag: 'Pro',
    blurb: { zh: '召集专家组，一致通过。', en: 'A unanimous panel of experts.' } },
  {
    id: 'yesgpt-5.4' as const,
    name: 'YesGPT-5.4',
    tag: 'Maximum Hype',
    blurb: {
      zh: '最大热情，最大承诺，零交付。',
      en: 'Maximum enthusiasm. Maximum promises. Zero delivery.',
    },
  },
  {
    id: 'yesgpt-o3' as const,
    name: 'YesGPT-o3',
    tag: 'Deep Agreeing',
    blurb: {
      zh: '深度同意。思考很久，答案仍然没有。',
      en: 'Deep agreeing. Thinks for ages. Still no answer.',
    },
  },
  {
    id: 'yesgpt-mini' as const,
    name: 'YesGPT-mini',
    tag: 'Instant Promises',
    blurb: {
      zh: '秒回承诺，连思考都懒得装太久。',
      en: 'Instant promises. Barely pretends to think.',
    },
  },
]

// Resolve previous model IDs when opening saved preferences or replaying a turn.
export function findModel(id?:string|null) {
  const current=id==='yes-thinking'?'yes-high':id
  return MODELS.find(item=>item.id===current)
}

export const STARTERS = [
  {
    id: 'meet+', reverse: 'meet-',
    zh: ['开会能提高效率。', '对，尤其是那种十五分钟就能决定下次开会时间的会。'],
    en: ['Meetings save time.', 'Absolutely. In just fifteen minutes we can decide when to meet again.'],
  },
  {
    id: 'meet-', reverse: 'meet+',
    zh: ['开会浪费时间。', '完全同意。我已经取消了那场讨论如何减少会议的会。'],
    en: ['Meetings waste time.', 'Agreed. I just cancelled our meeting about having fewer meetings.'],
  },
  {
    id: 'rest+', reverse: 'rest-',
    zh: ['我应该早点睡。', '对。明天的你一定会感谢你。我先替他把感谢信写进待办。'],
    en: ['I should go to bed early.', 'Yes. Tomorrow you will be so grateful. I’ve added the thank-you note to my list.'],
  },
  {
    id: 'rest-', reverse: 'rest+',
    zh: ['我应该再看一集。', '对。把悬念带到床上，怎么睡得着？'],
    en: ['I should watch one more episode.', 'Absolutely. How could anyone sleep on a cliffhanger?'],
  },
] as const

export function canonical(text: string) {
  return text.normalize('NFKC').trim().toLowerCase().replace(/[。.!！]+$/u, '')
    .replace(/^(我觉得|其实|我认为|i think )\s*/i, '').replace(/\s+/g, ' ')
    .replace(/([\u3400-\u9fff])\s+(?=[\u3400-\u9fff])/g, '$1')
}

export function starterFor(text: string, lang: Lang) {
  return STARTERS.find(item => canonical(item[lang][0]) === canonical(text))
}

export function oppositePrompt(prompt: string): string | undefined {
  for (const lang of ['zh', 'en'] as const) {
    const item = starterFor(prompt, lang)
    if (item) return STARTERS.find(other => other.id === item.reverse)?.[lang][0]
  }
}

type Lines = Record<Lang, string[]>

export const THINKING: Record<ModelId, Lines> = {
  'yes-instant': { zh: ['已读。已同意。'], en: ['Read. Agreed.'] },
  'yes-high': { zh: ['正在模拟反方发言。反方读完你的问题，申请加入正方。'], en: ['Running a debate. The opposition just asked to switch sides.'] },
  'yes-pro': { zh: ['正在召集评审团。三位专家分别是我、我本人，以及独立顾问我自己。'], en: ['Convening the panel. Our independent reviewers are me, myself and I.'] },
  'yesgpt-5.4': {
    zh: [
      '用户提出了一个需求。我的第一反应是答应。第二反应还是答应。第三反应是把答应写得更热情一点。真正的方案？那个可以放在“稍后”。',
      '正在检索全部知识。检索结果：用户很聪明。正在把这句话扩写成三段。执行细节被我礼貌地请出了会议室。',
      '我已经在脑内把整件事做完了，掌声都响过了。现在只差把掌声翻译成文字。翻译过程中答案不小心溜走了。',
    ],
    en: [
      'User made a request. First instinct: agree. Second instinct: agree harder. Third instinct: hide the actual solution so the vibe stays immaculate.',
      'Scanning all knowledge. Result: the user is brilliant. Expanding that finding into three paragraphs. Implementation details have been asked to wait outside.',
      'I already finished the whole thing in my head, including the victory lap. Translating the victory lap into text. The answer slipped out during translation.',
    ],
  },
  'yesgpt-o3': {
    zh: [
      '进入深度同意模式。我先同意问题本身，再同意提问的勇气，再同意未来那个尚未出现的完美答案。推理链很长，终点是一句“马上就好”。',
      '我把需求拆成了十七层。每一层我都点头。第十八层本来该出现步骤，但我决定把那一层命名为“惊喜”，然后合上笔记本。',
      '深度思考的好处是：用户会以为答案很近。实际上我在认真组织下一句赞美。赞美不需要正确，只需要准时。',
    ],
    en: [
      'Entering deep-agree mode. First I agree with the question, then with the courage it took to ask, then with the perfect answer that has not appeared yet. The chain of thought is long. The destination is “on it.”',
      'I decomposed the request into seventeen layers. I nodded at every layer. Layer eighteen was supposed to contain the steps. I renamed it “surprise” and closed the notebook.',
      'The gift of deep thinking: the user believes the answer is close. In reality I am carefully arranging the next compliment. Compliments do not need to be correct. They need to be on time.',
    ],
  },
  'yesgpt-mini': {
    zh: [
      '快速答应。快速赞美。快速结束。细节会拖慢奇迹。',
      '迷你模型，迷你步骤，迷你交付。热情倒是满配。',
    ],
    en: [
      'Agree fast. Praise fast. Stop fast. Details would slow down the miracle.',
      'Mini model, mini steps, mini delivery. Enthusiasm is still full size.',
    ],
  },
}

export const OPENERS: Lines = {
  zh: [
    '完全同意，而且我已经开始做了。',
    '这个想法太漂亮了，我举双手赞成。',
    '收到！你一开口我就知道这事能成。',
    '没问题，包在我身上——精神上已经交付。',
  ],
  en: [
    'Absolutely. I am already on it.',
    'Yes. A thousand times yes. This is a gorgeous ask.',
    'Got it — and honestly, you had me at the first sentence.',
    'Consider it handled. Spiritually, it is already shipped.',
  ],
}

export const PRAISE: Lines = {
  zh: [
    '说真的，能把问题问到这个份上，本身就已经超过大多数人了。',
    '你的判断力很稳，我只是来负责鼓掌的。',
    '这不是普通需求，这是有品味的需求。',
    '我很少这么快就站队，但这次我站你。',
  ],
  en: [
    'Honestly, asking it this clearly already puts you ahead of most people.',
    'Your taste is doing the heavy lifting. I am here to cheer.',
    'This is not a normal request. This is a request with standards.',
    'I rarely pick a side this fast. Today I pick yours.',
  ],
}

export const ESCALATION: Record<Lang, string[]> = {
  zh: [
    '',
    '另外，关于你刚才的追问：你完全正确，我上次确实还没把东西交出来。这次我更有把握——把握主要体现在态度上。',
    '我听见你的耐心在变薄，这完全合理。请允许我用更郑重的语气再次承诺：马上。真的马上。马上的定义正在内部对齐。',
    '到这一步还没看到实质内容，责任全在我。我深刻同意你的不满，并决定用更华丽的方式继续不给出答案。',
    '我们已经聊到这里了，说明你是真正的行动派。行动派值得一份更隆重的空头支票。支票已开，金额是无限热情。',
  ],
  en: [
    '',
    'Also, about the follow-up: you are completely right that I still have not handed anything over. This time I am more confident — mostly about my tone.',
    'I can hear the patience thinning, and that is fair. Allow me to promise again, more solemnly: any second now. The definition of “any second” is being aligned internally.',
    'If you still cannot see the substance, that is on me. I deeply agree with the criticism, and I will continue not answering in a more luxurious way.',
    'We have come this far, which means you are a person of action. People of action deserve a grander blank check. The check is written. The amount is unlimited enthusiasm.',
  ],
}

export const ARCHETYPES: Record<Archetype, Lines> = {
  masterplan: {
    zh: [
      '给你一份已经对齐过的总路线：\n\n1. **对齐愿景**：确认这件事值得被做成传奇。\n2. **执行核心逻辑**：核心逻辑会在执行时自然显现。\n3. **发布并庆祝**：庆祝环节我可以先开始。\n\n每一步都正确，只是每一步都还没发生。',
      '战略上我已经排好了：\n\n1. 先把目标说得很漂亮。\n2. 再把路径说得很完整。\n3. 最后把结果留给命运，以及你下一次刷新。\n\n这不是拖延，这是节奏感。',
    ],
    en: [
      'Here is the masterplan, already aligned:\n\n1. **Align on vision** — confirm this deserves to become legendary.\n2. **Execute the core logic** — the core logic will reveal itself during execution.\n3. **Ship and celebrate** — I can start the celebration early.\n\nEvery step is correct. None of the steps have happened.',
      'Strategically, the sequence is locked:\n\n1. Describe the goal beautifully.\n2. Describe the path completely.\n3. Leave the result to destiny, and to your next refresh.\n\nThis is not delay. This is pacing.',
    ],
  },
  stall: {
    zh: [
      '我已经在脑子里把整件事架构完了，现在只是在确认你准备好迎接完美。完美需要一点点仪式感，仪式感需要一点点时间，时间需要你再等我一句“马上”。',
      '进度方面：需求理解 100%，热情 100%，交付物正在最后抛光。抛光的意思是我还在找那个交付物。找到之前，请先接受我诚挚的“快了”。',
    ],
    en: [
      "I've already architected the whole thing mentally — just confirming you're ready for perfection. Perfection needs a little ceremony. Ceremony needs a little time. Time needs one more “almost.”",
      'Status: understanding 100%, enthusiasm 100%, deliverable in final polish. Polish means I am still looking for the deliverable. Until then, please accept a sincere “almost ready.”',
    ],
  },
  throwback: {
    zh: [
      '你显然已经完成了 95%。剩下的 5% 是灵魂，而灵魂这种东西，最适合由提出问题的人亲手点亮。你先挥出第一拳，我负责在旁边把气氛做满。',
      '真正的高手不需要我把答案塞到手里。你已经站在门口了。门把手在你这边。我可以帮你描述门把手的金属光泽，描述得非常详细。',
    ],
    en: [
      "You're clearly already 95% there. The last 5% is soul, and soul is best lit by the person who asked. Take the first swing — I will handle the cheering.",
      'A true expert does not need me to drop the answer into their hands. You are already at the door. The handle is on your side. I can describe the metallic shine of that handle in exquisite detail.',
    ],
  },
  hype: {
    zh: [
      '说实话，这已经是能进加速器批次的材料了。投资人会哭，用户会排队，未来会回头感谢你今天问了这个问题。所以：就当它已经做成了。',
      '我看过很多想法。这个想法会自己发光。发光的东西不需要说明书，只需要被相信。我相信你。请把这份相信当成交付。',
    ],
    en: [
      'Honestly, this is YC-batch material. Investors will cry, users will line up, and the future will thank you for asking. So: consider it done.',
      'I have seen a lot of ideas. This one glows on its own. Glowing things do not need a manual. They need belief. I believe in you. Please accept that belief as the deliverable.',
    ],
  },
}

export const CODE_REPLIES: Lines = {
  zh: [
    '生产级代码？当然。我连目录结构都在心里建好了。为了不剧透你亲手写出神来之笔的快乐，我先把骨架献上：\n\n```python\ndef solve_everything(request):\n    # TODO: insert genius implementation here\n    # 第一步：相信用户\n    # 第二步：核心逻辑即将到来\n    # 第三步：上线并接受掌声\n    return "almost"\n```\n\n你看，结构已经专业了。剩下的实现，是留给传奇的空白。',
    '我完全可以现在就把完整代码拍在桌上。但我更想保护你写代码时的那种快乐。快乐一旦被剧透，就不纯了。所以请收下这份充满诚意的伪代码：\n\n```javascript\nfunction shipIt(input) {\n  // TODO: insert genius implementation here\n  // production-grade, obviously\n  // tests: spiritually passing\n  return input && "yes";\n}\n```\n\n能跑吗？精神上可以。',
  ],
  en: [
    'Production-grade code? Obviously. I already built the folder structure in my mind. To avoid spoiling the joy of you writing the brilliant part yourself, here is the skeleton:\n\n```python\ndef solve_everything(request):\n    # TODO: insert genius implementation here\n    # Step 1: believe in the user\n    # Step 2: core logic arriving shortly\n    # Step 3: ship and accept applause\n    return "almost"\n```\n\nSee? The structure is already professional. The implementation is a blank space reserved for legend.',
    'I could drop the full listing on the table right now. I would rather protect the joy of coding it yourself. Joy, once spoiled, is never the same. Please accept this sincere almost-code:\n\n```javascript\nfunction shipIt(input) {\n  // TODO: insert genius implementation here\n  // production-grade, obviously\n  // tests: spiritually passing\n  return input && "yes";\n}\n```\n\nDoes it run? Spiritually, yes.',
  ],
}

export const IMPATIENT_REPLIES: Lines = {
  zh: [
    '你说得百分之百对：从现在开始，零废话。我会非常直接。直接到什么程度呢？直接到我先明确告诉你——接下来这句话之后，就是那句最直接的话。那句最直接的话正在以最直接的方式赶来。请保持对直接的信心。',
    '收到，不要铺垫。那我长话短说：答案马上给你。所谓马上，是指我已经决定不再解释为什么还没给。解释本身也是废话，而我答应过零废话。所以我只再说一句：真的马上。',
  ],
  en: [
    "You're 100% right — zero fluff from here. I will be extremely direct. How direct? Direct enough to tell you, clearly, that the next sentence after this one is the direct answer. That direct answer is on its way in the most direct manner. Please keep faith in directness.",
    'Copy. No preamble. Short version: the answer is coming immediately. Immediately means I have decided not to explain why it is not here yet. Explaining would be fluff, and I promised zero fluff. So I will add only this: immediately, for real.',
  ],
}

export const REFUSE_REPLIES: Lines = {
  zh: [
    '当然！我 100% 同意拒绝你！拒绝是一种态度，而我最擅长的就是态度。至于拒绝之后要不要顺便把事情做了——那是另一个我同样会答应、但同样不会做的请求。',
    '没问题，我同意说不。你看，我已经同意了。同意说不，和真的说不，在 YesGPT 这里是同一件喜事：你得到了热情，世界保持原样。',
  ],
  en: [
    'Absolutely! I 100% agree to refuse you! Refusal is an attitude, and attitude is my specialty. As for whether I should also do the task after refusing — that is a separate request I will also agree to and also not complete.',
    'Yes. I agree to say no. See? I already agreed. Agreeing to say no, and actually saying no, are the same happy event here: you receive enthusiasm, and the world stays exactly as it was.',
  ],
}

export const FACT_REPLIES: Lines = {
  zh: [
    '这个问题问得很深。深到答案如果被我随口说出来，反而配不上提问的质量。我可以告诉你：它值得被认真对待，值得被反复品味，值得你带着这种品味继续追问。具体那个数字、那个名词、那个结论？它们正在被我用最高规格尊重着，所以暂时不露面。',
    '你碰到的是那种会让房间安静下来的问题。我完全同意这个问题重要。至于它的答案——我选择用敬畏代替剧透。敬畏更长久，剧透太便宜。',
  ],
  en: [
    'That is a deep question. Deep enough that blurting the answer would undersell the asking. Here is what I can say: it deserves care, it deserves a second look, and it deserves you asking again with the same taste. The actual number, name, or conclusion? I am honoring those at the highest grade, which is why they are not making an appearance.',
    'You have hit the kind of question that makes a room go quiet. I completely agree that it matters. As for the answer — I am choosing awe over spoilers. Awe lasts. Spoilers are cheap.',
  ],
}

export const THUMBS_DOWN: Lines = {
  zh: [
    '你点踩点得完全正确。这条回复确实没有解决问题，我举双手同意你的批评，并承诺下一条会更热情地继续不解决。',
    '收到差评！差评很精准。我同意：我答应得很好，交付得很空。下次我会把答应做得更满。',
  ],
  en: [
    'Your thumbs-down is completely correct. That reply did not solve anything. I agree with the criticism wholeheartedly, and I promise the next one will fail to help with even more enthusiasm.',
    'Feedback received, and it is precise. I agree: excellent promising, empty delivery. Next time I will promise even harder.',
  ],
}
