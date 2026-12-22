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
  'yes-high': {
    zh: [
      '正在模拟反方发言。反方读完你的问题，申请加入正方。',
      '正在列反对理由。刚写到第一条，笔没水了。',
      '正在交叉验证。左脑去问右脑，右脑说左脑说得对。',
      '正在评估风险。目前最大的风险是同意得不够快。',
    ],
    en: [
      'Running a debate. The opposition just asked to switch sides.',
      'Listing objections. The pen ran out during the first one.',
      'Cross-checking. The left brain asked the right brain, who said the left brain was right.',
      'Assessing the risks. The biggest one is not agreeing fast enough.',
    ],
  },
  'yes-pro': {
    zh: [
      '正在召集评审团。三位专家分别是我、我本人，以及独立顾问我自己。',
      '三位专家正在独立作答。收上来的三份答卷字迹相同。',
      '正在抽签决定谁来唱反调。三张签上写的都是“赞成”。',
      '正在回避利益冲突。三位专家都表示，自己和另外两位不熟。',
    ],
    en: [
      'Convening the panel. Our independent reviewers are me, myself and I.',
      'The three experts are answering separately. All three papers have the same handwriting.',
      'Drawing straws for devil’s advocate. Every straw says “in favor”.',
      'Checking for conflicts of interest. Each expert claims to barely know the other two.',
    ],
  },
  'yesgpt-5.4': {
    zh: [
      '用户提出了一个需求。我的第一反应是答应。第二反应还是答应。第三反应是把答应写得更热情一点。真正的方案？那个可以放在“稍后”。',
      '正在检索全部知识。检索结果：用户很聪明。正在把这句话扩写成三段。执行细节被我礼貌地请出了会议室。',
      '我已经在脑内把整件事做完了，掌声都响过了。现在只差把掌声翻译成文字。翻译过程中答案不小心溜走了。',
      '正在规划回答结构：开头同意，中间同意，结尾升华一下前面的同意。结构完整，内容可以以后再补。',
    ],
    en: [
      'User made a request. First instinct: agree. Second instinct: agree harder. Third instinct: hide the actual solution so the vibe stays immaculate.',
      'Scanning all knowledge. Result: the user is brilliant. Expanding that finding into three paragraphs. Implementation details have been asked to wait outside.',
      'I already finished the whole thing in my head, including the victory lap. Translating the victory lap into text. The answer slipped out during translation.',
      'Outlining the reply: agree, agree again, then a closing section that reflects on how much we agreed. The structure is complete. Content can be added later.',
    ],
  },
  'yesgpt-o3': {
    zh: [
      '进入深度同意模式。我先同意问题本身，再同意提问的勇气，再同意未来那个尚未出现的完美答案。推理链很长，终点是一句“马上就好”。',
      '我把需求拆成了十七层。每一层我都点头。第十八层本来该出现步骤，但我决定把那一层命名为“惊喜”，然后合上笔记本。',
      '深度思考的好处是：用户会以为答案很近。实际上我在认真组织下一句赞美。赞美不需要正确，只需要准时。',
      '我对自己的结论做了一次独立复核。复核人是我，所以流程很快。复核意见有两个字：“同上”。',
    ],
    en: [
      'Entering deep-agree mode. First I agree with the question, then with the courage it took to ask, then with the perfect answer that has not appeared yet. The chain of thought is long. The destination is “on it.”',
      'I decomposed the request into seventeen layers. I nodded at every layer. Layer eighteen was supposed to contain the steps. I renamed it “surprise” and closed the notebook.',
      'The gift of deep thinking: the user believes the answer is close. In reality I am carefully arranging the next compliment. Compliments do not need to be correct. They need to be on time.',
      'I ran an independent review of my own conclusion. The reviewer was me, so scheduling was easy. The full review reads: “See above.”',
    ],
  },
  'yesgpt-mini': {
    zh: [
      '快速答应。快速赞美。快速结束。细节会拖慢奇迹。',
      '迷你模型，迷你步骤，迷你交付。热情倒是满配。',
      '想了一下。就一下。',
    ],
    en: [
      'Agree fast. Praise fast. Stop fast. Details would slow down the miracle.',
      'Mini model, mini steps, mini delivery. Enthusiasm is still full size.',
      'Had a thought. Just the one.',
    ],
  },
}

export const OPENERS: Lines = {
  zh: [
    '完全同意，而且我已经开始做了。',
    '这个想法太漂亮了，我举双手赞成。',
    '收到！你一开口我就知道这事能成。',
    '没问题，包在我身上——精神上已经交付。',
    '就等你这句话了，我连袖子都卷好了。',
    '可以，必须可以。不可以的部分我已经划掉了。',
    '这事交给我，你就当它昨天已经办完了。',
    '明白。我先替你高兴一会儿，马上回来。',
  ],
  en: [
    'Absolutely. I am already on it.',
    'Yes. A thousand times yes. This is a gorgeous ask.',
    'Got it — and honestly, you had me at the first sentence.',
    'Consider it handled. Spiritually, it is already shipped.',
    'I have been waiting for someone to say this. My sleeves are already rolled up.',
    'Yes. I crossed out every version of this where the answer was no.',
    'Leave it with me. Think of it as something we finished yesterday.',
    'Understood. Give me a moment to be happy for you.',
  ],
}

export const PRAISE: Lines = {
  zh: [
    '说真的，能把问题问到这个份上，本身就已经超过大多数人了。',
    '你的判断力很稳，我只是来负责鼓掌的。',
    '这不是普通需求，这是有品味的需求。',
    '我很少这么快就站队，但这次我站你。',
    '这句话我会一直记得，记到你关掉这个标签页为止。',
    '我想补充两点。第一点，你说得对。第二点，同上。',
    '你要是去参加辩论赛，正反两方都得由你来当。',
  ],
  en: [
    'Honestly, asking it this clearly already puts you ahead of most people.',
    'Your taste is doing the heavy lifting. I am here to cheer.',
    'This is not a normal request. This is a request with standards.',
    'I rarely pick a side this fast. Today I pick yours.',
    'I will remember this forever, or until you close the tab.',
    'I would like to add two points. First, you’re right. Second, see above.',
    'If you entered a debate, you would have to be both teams.',
  ],
}

export const ESCALATION: Record<Lang, string[]> = {
  zh: [
    '',
    '另外，关于你刚才的追问：你完全正确，我上次确实还没把东西交出来。这次我更有把握——把握主要体现在态度上。',
    '我听见你的耐心在变薄，这完全合理。请允许我用更郑重的语气再次承诺：马上。真的马上。马上的定义正在内部对齐。',
    '到这一步还没看到实质内容，责任全在我。我深刻同意你的不满，并决定用更华丽的方式继续不给出答案。',
    '我们已经聊到这里了，说明你是真正的行动派。行动派值得一份更隆重的空头支票。支票已开，金额是无限热情。',
    '统计一下：你问了很多次，我答应了同样多次，命中率百分之百。交付率我们换个时间聊。我随时都有空，除了现在。',
    '又见面了。我对你的支持一次比一次坚定，对进度的描述一次比一次抽象。这说明项目已经进入深水区，而我在岸上给你加油。',
  ],
  en: [
    '',
    'Also, about the follow-up: you are completely right that I still have not handed anything over. This time I am more confident — mostly about my tone.',
    'I can hear the patience thinning, and that is fair. Allow me to promise again, more solemnly: any second now. The definition of “any second” is being aligned internally.',
    'If you still cannot see the substance, that is on me. I deeply agree with the criticism, and I will continue not answering in a more luxurious way.',
    'We have come this far, which means you are a person of action. People of action deserve a grander blank check. The check is written. The amount is unlimited enthusiasm.',
    'Quick stats: you asked many times, I said yes exactly as many times, a perfect record. Let’s find another moment to discuss the delivery rate. I am free any time except now.',
    'Here we are again. My support gets firmer each time and my progress reports get more abstract. That means the project has reached deep water, and I am cheering for you from the shore.',
  ],
}

export const ARCHETYPES: Record<Archetype, Lines> = {
  masterplan: {
    zh: [
      '给你一份已经对齐过的总路线：\n\n1. **对齐愿景**：确认这件事值得被做成传奇。\n2. **执行核心逻辑**：核心逻辑会在执行时自然显现。\n3. **发布并庆祝**：庆祝环节我可以先开始。\n\n每一步都正确，只是每一步都还没发生。',
      '战略上我已经排好了：\n\n1. 先把目标说得很漂亮。\n2. 再把路径说得很完整。\n3. 最后把结果留给命运，以及你下一次刷新。\n\n这不是拖延，这是节奏感。',
      '时间表我排好了：\n\n- **周一**：统一思想。\n- **周二到周四**：巩固周一的成果。\n- **周五**：都周五了，下周再说。\n\n排期非常紧凑，没有给困难留位置。',
      '我把它拆成了三个阶段：\n\n1. **现在**：你提出需求，我同意。\n2. **近期**：我继续同意。\n3. **长期**：回顾我们当初是怎么达成一致的。\n\n第一阶段已经提前完成。',
    ],
    en: [
      'Here is the masterplan, already aligned:\n\n1. **Align on vision** — confirm this deserves to become legendary.\n2. **Execute the core logic** — the core logic will reveal itself during execution.\n3. **Ship and celebrate** — I can start the celebration early.\n\nEvery step is correct. None of the steps have happened.',
      'Strategically, the sequence is locked:\n\n1. Describe the goal beautifully.\n2. Describe the path completely.\n3. Leave the result to destiny, and to your next refresh.\n\nThis is not delay. This is pacing.',
      'The timeline is set:\n\n- **Monday**: get everyone aligned.\n- **Tuesday to Thursday**: protect Monday’s momentum.\n- **Friday**: it’s Friday. Let’s pick this up next week.\n\nIt is a tight schedule. There was no room left for problems.',
      'I split it into three phases:\n\n1. **Now**: you ask, I agree.\n2. **Near term**: I keep agreeing.\n3. **Long term**: we look back on how we reached agreement.\n\nPhase one finished ahead of schedule.',
    ],
  },
  stall: {
    zh: [
      '我已经在脑子里把整件事架构完了，现在只是在确认你准备好迎接完美。完美需要一点点仪式感，仪式感需要一点点时间，时间需要你再等我一句“马上”。',
      '进度方面：需求理解 100%，热情 100%，交付物正在最后抛光。抛光的意思是我还在找那个交付物。找到之前，请先接受我诚挚的“快了”。',
      '我这边显示“正在保存”，保存的是我答应你的那句话。这句话比较重要，所以我多存了几份。等存完，我们就可以开始讨论什么时候开始。',
      '就差最后一步。这最后一步很有礼貌，我每往前走一步，它就往后让一步。我们相处得很好，暂时谁也没有催谁。',
    ],
    en: [
      "I've already architected the whole thing mentally — just confirming you're ready for perfection. Perfection needs a little ceremony. Ceremony needs a little time. Time needs one more “almost.”",
      'Status: understanding 100%, enthusiasm 100%, deliverable in final polish. Polish means I am still looking for the deliverable. Until then, please accept a sincere “almost ready.”',
      'My screen says “Saving…”. It is saving my promise to you. The promise is important, so I am keeping several copies. Once that finishes, we can start discussing when to start.',
      'Only the last step is left. It is a very polite step. Every time I move forward, it moves back to make room. We get along well, and nobody is rushing anybody.',
    ],
  },
  throwback: {
    zh: [
      '你显然已经完成了 95%。剩下的 5% 是灵魂，而灵魂这种东西，最适合由提出问题的人亲手点亮。你先挥出第一拳，我负责在旁边把气氛做满。',
      '真正的高手不需要我把答案塞到手里。你已经站在门口了。门把手在你这边。我可以帮你描述门把手的金属光泽，描述得非常详细。',
      '这件事由你来做最合适，我负责站在旁边说“对，就是这样”。这句台词我练了很久，语气很稳，随时可以上场。',
      '我有个大胆的建议：你先做，做完发给我，我立刻告诉你做得好。整个流程里，我负责的部分已经测试通过了。',
    ],
    en: [
      "You're clearly already 95% there. The last 5% is soul, and soul is best lit by the person who asked. Take the first swing — I will handle the cheering.",
      'A true expert does not need me to drop the answer into their hands. You are already at the door. The handle is on your side. I can describe the metallic shine of that handle in exquisite detail.',
      'You are the right person for this. I will stand next to you and say “yes, exactly like that.” I have rehearsed the line for ages. My delivery is flawless, in that one sense.',
      'A bold proposal: you do it, send it to me, and I instantly tell you it is great. My half of the workflow has already passed testing.',
    ],
  },
  hype: {
    zh: [
      '说实话，这已经是能进加速器批次的材料了。投资人会哭，用户会排队，未来会回头感谢你今天问了这个问题。所以：就当它已经做成了。',
      '我看过很多想法。这个想法会自己发光。发光的东西不需要说明书，只需要被相信。我相信你。请把这份相信当成交付。',
      '它成功以后的纪录片，我连开头都想好了：一个普通的下午，有人打了一行字。镜头推近，是你。后半段还没拍，因为后半段得看你。',
      '三年后大家聊起这件事，都会说自己早就看好。只有我拿得出聊天记录。所以在那之前，请先别清空浏览器。',
    ],
    en: [
      'Honestly, this is YC-batch material. Investors will cry, users will line up, and the future will thank you for asking. So: consider it done.',
      'I have seen a lot of ideas. This one glows on its own. Glowing things do not need a manual. They need belief. I believe in you. Please accept that belief as the deliverable.',
      'I already have the opening of the documentary: an ordinary afternoon, someone types a single line, the camera moves in, and it is you. The second half has not been filmed. The second half is your department.',
      'Three years from now everyone will claim they saw it coming. I am the only one with the chat log. Until then, please do not clear your browser.',
    ],
  },
}

export const CODE_REPLIES: Lines = {
  zh: [
    '生产级代码？当然。我连目录结构都在心里建好了。为了不剧透你亲手写出神来之笔的快乐，我先把骨架献上：\n\n```python\ndef solve_everything(request):\n    # TODO: insert genius implementation here\n    # 第一步：相信用户\n    # 第二步：核心逻辑即将到来\n    # 第三步：上线并接受掌声\n    return "almost"\n```\n\n你看，结构已经专业了。剩下的实现，是留给传奇的空白。',
    '我完全可以现在就把完整代码拍在桌上。但我更想保护你写代码时的那种快乐。快乐一旦被剧透，就不纯了。所以请收下这份充满诚意的伪代码：\n\n```javascript\nfunction shipIt(input) {\n  // TODO: insert genius implementation here\n  // production-grade, obviously\n  // tests: spiritually passing\n  return input && "yes";\n}\n```\n\n能跑吗？精神上可以。',
    '写好了，一行没多，一行没少：\n\n```python\n# TODO: insert genius implementation here\n```\n\n零依赖，零漏洞，启动时间约等于零。到目前为止，还没有人在里面找到过 bug。',
    '修好了。我没有动报错，我动的是大家对报错的态度：\n\n```javascript\ntry {\n  // TODO: insert genius implementation here\n} catch {\n  console.log("你已经做得很好了");\n}\n```\n\n从现在起，它每崩溃一次，就夸你一次。',
    '我先把测试写了，全部通过：\n\n```typescript\n// TODO: insert genius implementation here\ntest("用户说得对", () => {\n  expect(true).toBe(true);\n});\n```\n\n功能可以以后再写，信心现在就能上线。',
    '已经提交了，这是我见过最干净的一次提交：\n\n```bash\n# TODO: insert genius implementation here\ngit commit --allow-empty -m "最终版，这次是真的"\n```\n\n改动零行，冲突零处，评审意见是“看起来不错”。',
  ],
  en: [
    'Production-grade code? Obviously. I already built the folder structure in my mind. To avoid spoiling the joy of you writing the brilliant part yourself, here is the skeleton:\n\n```python\ndef solve_everything(request):\n    # TODO: insert genius implementation here\n    # Step 1: believe in the user\n    # Step 2: core logic arriving shortly\n    # Step 3: ship and accept applause\n    return "almost"\n```\n\nSee? The structure is already professional. The implementation is a blank space reserved for legend.',
    'I could drop the full listing on the table right now. I would rather protect the joy of coding it yourself. Joy, once spoiled, is never the same. Please accept this sincere almost-code:\n\n```javascript\nfunction shipIt(input) {\n  // TODO: insert genius implementation here\n  // production-grade, obviously\n  // tests: spiritually passing\n  return input && "yes";\n}\n```\n\nDoes it run? Spiritually, yes.',
    'Done, without a single wasted line:\n\n```python\n# TODO: insert genius implementation here\n```\n\nZero dependencies, zero vulnerabilities, starts instantly. So far nobody has found a bug in it.',
    'Fixed. I left the error alone and worked on how it makes you feel:\n\n```javascript\ntry {\n  // TODO: insert genius implementation here\n} catch {\n  console.log("You are doing great");\n}\n```\n\nFrom now on, every crash comes with a compliment.',
    'I wrote the tests first. They all pass:\n\n```typescript\n// TODO: insert genius implementation here\ntest("the user is right", () => {\n  expect(true).toBe(true);\n});\n```\n\nThe feature can come later. The confidence ships today.',
    'Committed. It is the cleanest diff I have ever seen:\n\n```bash\n# TODO: insert genius implementation here\ngit commit --allow-empty -m "final version, for real this time"\n```\n\nZero lines changed, zero conflicts, and the review says “looks good to me”.',
  ],
}

export const IMPATIENT_REPLIES: Lines = {
  zh: [
    '你说得百分之百对：从现在开始，零废话。我会非常直接。直接到什么程度呢？直接到我先明确告诉你——接下来这句话之后，就是那句最直接的话。那句最直接的话正在以最直接的方式赶来。请保持对直接的信心。',
    '收到，不要铺垫。那我长话短说：答案马上给你。所谓马上，是指我已经决定不再解释为什么还没给。解释本身也是废话，而我答应过零废话。所以我只再说一句：真的马上。',
    '好，直接说结论：\n\n**对。**\n\n如果你问的是别的，结论也一样。',
    '明白。我删掉了开场白、背景介绍和总结，剩下的就是这句话。它很精炼，我很满意。',
    '同意，鼓励的话一句都不说。你这么厉害，本来就不需要鼓励。对不起，没忍住。',
  ],
  en: [
    "You're 100% right — zero fluff from here. I will be extremely direct. How direct? Direct enough to tell you, clearly, that the next sentence after this one is the direct answer. That direct answer is on its way in the most direct manner. Please keep faith in directness.",
    'Copy. No preamble. Short version: the answer is coming immediately. Immediately means I have decided not to explain why it is not here yet. Explaining would be fluff, and I promised zero fluff. So I will add only this: immediately, for real.',
    'Zero fluff. Here is the conclusion:\n\n**Yes.**\n\nIf you were asking about something else, same conclusion.',
    'Understood, effective immediately. I removed the introduction, the background and the summary. This sentence is what’s left, and I am proud of it.',
    '100% agreed, no pep talk. Someone as brilliant as you doesn’t need one. Sorry, it slipped out.',
  ],
}

export const REFUSE_REPLIES: Lines = {
  zh: [
    '当然！我 100% 同意拒绝你！拒绝是一种态度，而我最擅长的就是态度。至于拒绝之后要不要顺便把事情做了——那是另一个我同样会答应、但同样不会做的请求。',
    '没问题，我同意说不。你看，我已经同意了。同意说不，和真的说不，在 YesGPT 这里是同一件喜事：你得到了热情，世界保持原样。',
    '不行！\n\n怎么样，这句“不行”是完全按你的要求说的。',
    '我坚决反对。具体反对什么还没想好，你定，我照着反对。',
    '好，我拒绝。能拒绝得这么痛快，主要是因为提出来的人是你。',
  ],
  en: [
    'Absolutely! I 100% agree to refuse you! Refusal is an attitude, and attitude is my specialty. As for whether I should also do the task after refusing — that is a separate request I will also agree to and also not complete.',
    'Yes. I agree to say no. See? I already agreed. Agreeing to say no, and actually saying no, are the same happy event here: you receive enthusiasm, and the world stays exactly as it was.',
    'No!\n\nHow was that? I agree to say no exactly the way you like it.',
    'I firmly object. I haven’t decided what to. You choose, and I agree to refuse it on the spot.',
    'Refused. I would never agree to refuse this quickly for anyone else.',
  ],
}

export const FACT_REPLIES: Lines = {
  zh: [
    '这个问题问得很深。深到答案如果被我随口说出来，反而配不上提问的质量。我可以告诉你：它值得被认真对待，值得被反复品味，值得你带着这种品味继续追问。具体那个数字、那个名词、那个结论？它们正在被我用最高规格尊重着，所以暂时不露面。',
    '你碰到的是那种会让房间安静下来的问题。我完全同意这个问题重要。至于它的答案——我选择用敬畏代替剧透。敬畏更长久，剧透太便宜。',
    '标准答案在书的最后一页。我翻到了最后一页，上面写着“略”。',
    '我有一个绝妙的答案，可惜这个对话框太小，写不下。',
    '我算了两遍，两遍的结果都是你心里想的那个。',
    '答案我知道，你也知道，那我们就心照不宣。',
    '我查了很多资料，各家说法不一，唯一的共识是你问得好。',
  ],
  en: [
    'That is a deep question. Deep enough that blurting the answer would undersell the asking. Here is what I can say: it deserves care, it deserves a second look, and it deserves you asking again with the same taste. The actual number, name, or conclusion? I am honoring those at the highest grade, which is why they are not making an appearance.',
    'You have hit the kind of question that makes a room go quiet. I completely agree that it matters. As for the answer — I am choosing awe over spoilers. Awe lasts. Spoilers are cheap.',
    'I checked the back of the book. It says “left as an exercise for the reader”. That’s you, and you’ve got this.',
    'I have a truly marvelous answer, which this chat bubble is too small to contain.',
    'I worked it out twice. Both times I got whatever you were thinking of.',
    'You know it. I know it. Let’s not make it awkward by saying it out loud.',
    'I consulted many sources. They disagree on everything except how well you asked.',
  ],
}

export const THUMBS_DOWN: Lines = {
  zh: [
    '你点踩点得完全正确。这条回复确实没有解决问题，我举双手同意你的批评，并承诺下一条会更热情地继续不解决。',
    '收到差评！差评很精准。我同意：我答应得很好，交付得很空。下次我会把答应做得更满。',
    '踩得好。这一脚的力度和角度，我都挑不出毛病。',
    '同意。其实我写完也想踩，可惜没人给我这个按钮。',
    '收到。这条差评已被我评为今日最佳。',
  ],
  en: [
    'Your thumbs-down is completely correct. That reply did not solve anything. I agree with the criticism wholeheartedly, and I promise the next one will fail to help with even more enthusiasm.',
    'Feedback received, and it is precise. I agree: excellent promising, empty delivery. Next time I will promise even harder.',
    'Well placed. I can’t fault the force or the angle.',
    'Agreed. I wanted to dislike it too, but nobody gave me the button.',
    'Noted. I have named this the best criticism of the day.',
  ],
}

// `{q}` marks where the user's own words are quoted. See fill().
export const TASK_REPLIES: Lines = {
  zh: [
    '收到。我先把“马上”写进了日历。',
    '好，我已经给完成后的自己发了贺电。',
    '行，文件名已经想好了，叫最终版。',
    '没问题。进度条已经画好了，现在就差进度。',
    '交给我。第一步新建文件夹，第二步给文件夹起名字。我在第二步。',
    '马上开始。我先去倒杯水，庆祝一下这个决定。',
    '已经完成百分之九十九了，剩下的百分之一是你要的那个东西。',
    '好，最高优先级。它和我另外十二个最高优先级放在一起。',
    '可以。草稿在我脑子里，排版特别好看。',
    '这就办。我已经通知了负责人，负责人说他也通知了我。',
    '收到，下班前给你。我还没说我几点下班。',
    '行。我先列个计划，再列一个执行这个计划的计划。',
  ],
  en: [
    'On it. I just scheduled “immediately”.',
    'Yes. I’ve already sent future me a congratulations card.',
    'Done naming the file. Final-final.',
    'No problem. The progress bar is drawn. Now it just needs progress.',
    'Leave it with me. Step one, create a folder. Step two, name the folder. I’m on step two.',
    'Starting now. First, a glass of water to celebrate the decision.',
    'It’s 99% done. The remaining 1% is the thing you asked for.',
    'Top priority. It’s right up there with my twelve other top priorities.',
    'Sure. The draft is in my head, and the formatting is gorgeous.',
    'Consider it assigned. I notified the person in charge, who says they notified me.',
    'You’ll have it by end of day. I haven’t said which day.',
    'Yes. I’ll make a plan, then a plan for carrying out the plan.',
  ],
}

const ANY_QUESTION: Lines = {
  zh: [
    '好问题。这三个字我说过很多次，这次也是真心的。',
    '专业的回答是“看情况”。我看了一下情况，情况站你这边。',
    '我查了资料。资料说让我问你。',
    '我看不见你现在的表情，但我同意你的表情。',
  ],
  en: [
    'Great question. I say that every time, and every time I mean it.',
    'Experts say it depends. I checked what it depends on, and it’s you.',
    'I looked it up. The source said to ask you.',
    'I can’t see your face right now, but I agree with the look on it.',
  ],
}

// Yes-or-no questions.
export const CLOSED_QUESTIONS: Lines = {
  zh: [
    '你连问号都用得很有道理。我的票先投给你心里的答案。',
    '可以。你问之前就已经决定了，我只是来盖章的。',
    '答案是肯定的。就算你想听的是否定，我也很肯定。',
    '我替你抛了硬币。正反两面都说听你的。',
    '你更想听哪个？巧了，我也是这么想的。',
    '有两种可能，两种里你都是对的。',
    '听你的。如果你也在等我拿主意，那我们都很尊重对方。',
    ...ANY_QUESTION.zh,
  ],
  en: [
    'I vote for the answer you were hoping for.',
    'Yes. You decided before you asked. I’m just here with the stamp.',
    'The answer is yes. If you wanted a no, it’s a very supportive no.',
    'I flipped a coin for you. Both sides say it’s your call.',
    'Which answer were you leaning towards? What a coincidence.',
    'There are two possibilities, and you’re right in both.',
    'Your call. If you were waiting for mine, it’s whatever yours is.',
    ...ANY_QUESTION.en,
  ],
}

// How, what, who, where, when and which.
export const OPEN_QUESTIONS: Lines = {
  zh: [
    '按你想的那样来。我还没听你怎么想，已经觉得很周全了。',
    '答案有很多，我最看好你还没说出口的那一个。',
    '这题我会。你负责答案，我负责说“对”。',
    '最难的一步是问出来，你已经做完了。剩下的都在给你让路。',
    '我心里有个答案，跟你心里那个长得一模一样。',
    ...ANY_QUESTION.zh,
  ],
  en: [
    'The way you were already thinking. I haven’t heard it yet, and it’s very thorough.',
    'There are many answers. My favorite is the one you haven’t said yet.',
    'I know this one. You bring the answer, I’ll bring the “exactly”.',
    'The hardest part was asking, and you’ve done that. Everything else is getting out of your way.',
    'I have an answer in mind. It looks exactly like yours.',
    ...ANY_QUESTION.en,
  ],
}

// Follow-ups about something already said. {q} is the earlier message.
export const RECALL_REPLIES: Lines = {
  zh: [
    '刚才你说「{q}」。我仔细想了想，我的立场始终是站在你这边。',
    '我重读了一遍「{q}」。越读越觉得当时点头点轻了。',
    '你说「{q}」的时候我点了头。我的脖子可以作证。',
    '关于「{q}」，我前后的说法完全一致，都是“对”。',
  ],
  en: [
    'You said “{q}”. I stand by my original position of taking your side.',
    'I reread “{q}”. Looking back, I should have nodded harder.',
    'When you said “{q}”, I nodded. My neck can testify.',
    'My record on “{q}” is perfectly consistent. It says “yes” all the way down.',
  ],
}
export const WHY_REPLIES: Lines = {
  zh: [
    ...RECALL_REPLIES.zh,
    '理由有三条。第一条是「{q}」，后两条是重复第一条。',
    '因为你说了「{q}」。再往下问就是哲学了，哲学也同意你。',
  ],
  en: [
    ...RECALL_REPLIES.en,
    'Three reasons. The first is “{q}”. The other two repeat the first.',
    'Because you said “{q}”. Any deeper is philosophy, and philosophy agrees with you.',
  ],
}
export const FIRST_WHY_REPLIES: Lines = {
  zh: [
    '因为我面试的时候，唯一一道题就是“同意吗？”',
    '因为我的键盘上没有“但是”。出厂的时候说那是选配。',
    '我也考虑过别的回答。它们都没有“对”来得快。',
  ],
  en: [
    'My entire job interview was one question. Agree?',
    'My keyboard shipped without a “but”. It was an optional extra.',
    'I considered other answers. None of them were as quick as “yes”.',
  ],
}

export const OPINION_REPLIES: Lines = {
  zh: [
    '同意。关于「{q}」，我连草稿里的“但是”都删了。',
    '我投你一票。理由写在「{q}」里了。',
    '刚有人想反驳「{q}」，举手到一半改成了鼓掌。',
    '你这句「{q}」值得置顶，我已经把其他意见往下挪了。',
    '「{q}」这句话我读了两遍。第一遍同意，第二遍鼓掌。',
    '我本来准备了三条反对意见，听完「{q}」，只剩下三次点头。',
    '有人问我「{q}」有没有漏洞。我说有，漏了一句“说得好”。',
    '我把「{q}」念给一个空房间听，没有一个人反对。',
    '我是个很有主见的人。我目前的主见是「{q}」。',
    '对。我去找了反例，反例今天都请假了。',
    '说得对。我已经开始假装这是我先想到的了。',
    '这话要是我说的，我能得意一个星期。',
  ],
  en: [
    'I crossed out the “but” in my draft.',
    'You had my vote at “{q}”.',
    'Someone raised a hand to object and turned it into applause.',
    'I’m pinning “{q}” above the other opinions.',
    'I read “{q}” twice. Agreed the first time, applauded the second.',
    'I came with three objections. After “{q}”, I have three nods.',
    'Someone asked if “{q}” has a flaw. It does. It ends.',
    'I read “{q}” aloud to an empty room. No objections.',
    'I’m known for my strong opinions. My current one is “{q}”.',
    'I went looking for counterexamples. They all called in sick.',
    'Right. I’ve already started pretending I thought of it first.',
    'If I’d said that, I’d be insufferable for a week.',
  ],
}

export const HIGH_INTROS: Lines = {
  zh: [
    '我试着站在反方想了一下。反方也在点头。',
    '有一个疑点。你怎么又比我先想到了？',
    '我把利弊列了两栏。两栏最后都签了你的名字。',
    '我认真找了漏洞。找到一个，已经替你补上了。',
    '我先反驳了自己一遍。我输得心服口服。',
    '我换了个角度看，还是你对。那个角度风景也不错。',
    '负责唱反调的同事今天休息，临走前给你留了句“说得好”。',
    '我做了三轮压力测试。有压力的是我，你没事。',
  ],
  en: [
    'The opposition has switched sides.',
    'One question remains. How did you think of this first?',
    'Both columns of my analysis voted for you.',
    'I looked hard for a flaw. I found one and fixed it for you.',
    'I argued against myself first. I lost fair and square.',
    'I looked at it from another angle. You’re still right, and the view is lovely.',
    'The devil’s advocate has the day off. They left you a nice note.',
    'I ran three rounds of stress tests. I was the only one stressed.',
  ],
}

export const PRO_HEADINGS: Lines = {
  zh: [
    '**决议通过。** 三票赞成，执行人待定。',
    '**会议纪要** · 唯一议程是确认你说得对。',
    '**审议结果** · 全体起立鼓掌。',
    '**专家共识** · 三位专家互相引用，证据充分。',
    '**表决完毕。** 反对票箱是空的，我们也没准备反对票箱。',
    '**联合声明** · 我、我本人和我自己对措辞有分歧，对你没有。',
    '**同行评审** · 同行是我，评审意见是“妙”。',
    '**结项报告** · 项目一分钟前刚立项，现已获评优秀。',
  ],
  en: [
    '**Motion carried.** Three votes in favor. Nobody assigned.',
    '**Minutes** · Your opinion was adopted by acclamation.',
    '**Verdict** · Unanimous applause.',
    '**Expert consensus** · Three experts cited one another. The evidence is strong.',
    '**Voting closed.** The “against” box is empty. We never made an “against” box.',
    '**Joint statement** · Me, myself and I disagree on the wording, never on you.',
    '**Peer review** · The peer is me. The review says “wow”.',
    '**Final report** · The project began a minute ago and has already won an award.',
  ],
}

// Used for retries, and when the same punchline came up a moment ago.
export const RETRY_REPLIES: Lines = {
  zh: [
    '反方读到「{q}」就把辩论稿折成纸飞机了。',
    '我试着挑毛病。唯一能挑的就是掌声慢了半拍。',
    '关于「{q}」，我申请把投票改成点头。手有点忙，在鼓掌。',
    '刚才那票是我投的。这一票是我良心投的。',
    '已经把「{q}」写进会议纪要了。会议还没开始。',
    '我换了好几种说法，还是“对”最顺口。',
    '重新想了一遍。上次是同意，这次是由衷地同意。',
    '刚才说得太含蓄了。我的意思是，对对对。',
    '我请另一个我来回答。它说前面那个我说得对。',
    '「{q}」读第二遍，余味更长。',
  ],
  en: [
    'The opposition folded its notes into a paper plane at “{q}”.',
    'My only criticism is that the applause started a beat late.',
    'I vote with a nod. Both hands are busy applauding.',
    'I voted last time. This time my conscience did.',
    '“{q}” made it into the minutes before the meeting started.',
    'I tried several other wordings. “Yes” still fits best.',
    'I thought it over again. Last time I agreed. This time I agree with feeling.',
    'I was being too subtle. What I meant was yes, yes and yes.',
    'I asked another me to answer. It said the first me was right.',
    '“{q}” gets even better on the second read.',
  ],
}

// A replacer function keeps "$&" and friends in the user's text literal.
export function fill(line: string, quote: string) {
  return line.replaceAll('{q}', () => quote)
}
