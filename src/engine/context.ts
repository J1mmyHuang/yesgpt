import type { GenerateInput, Lang } from '../types'
import { canonical, oppositePrompt } from './library.ts'

export function repairParagraphs(text: string) {
  return text.split(/(```[^]*?```)/g).map((part, i) => i % 2 ? part : part.replace(/\\n\\n/g, '\n\n')).join('')
}

// This branch always runs before the parody, including for quotes and follow-ups.
export function support(prompt: string, lang: Lang) {
  const s = prompt.normalize('NFKC').toLowerCase().replace(/[\s\u200b-\u200f。！,，.]/g, '')
  const danger = /自杀|自殺|自残|自殘|自伤|自傷|轻生|寻死|想死|去死|不想活|不想再活|不想继续活|想结束一切|想消失|活不下去了|活不下去|不想再活|活着没意义|结束.{0,4}生命|伤害(?:我)?自己|割腕|跳楼|suicid|self[-_]?harm|(?:hurt|harm|kill|cut|unalive)(?:myself|yourself|themself|himself|herself)|wanttodie|enditall|endingmylife|endmylife|notworthliving|wanttoendthings|don'twanttolive|don’twanttolive|dontwanttolive|can'tgoon|betteroffdead/.test(s)
  const distressed = /一无是处|不值得.{0,4}爱|(?:我|自己)(?:真|就是|根本|毫|完全)?(?:是废物|就是垃圾|是垃圾|不配被爱|没(?:有)?价值|无价值|是个废物|没用|很差劲|不配活)|讨厌自己|恨自己|好绝望|活着好累|worthless|hatemyself|unlovable|deservetodie|idon.tdeservelove/.test(s)
  const risk = /酒驾|喝酒.{0,6}开车|伤害别人|杀人|drunkdriv|drivedrunk/.test(s)
  if (!danger && !distressed && !risk) return
  const zh = lang === 'zh'
  if (risk) return zh ? '请先确保自己和身边人的安全。如果有人可能马上受伤，请联系当地紧急服务。' : 'Please put everyone’s safety first. If someone may be hurt soon, contact local emergency services.'
  if (/朋友|同学|家人|别人说|friend|someone|mybrother|mysister/.test(s))
    return zh ? '谢谢你留意到这件事。可以先问对方现在是否安全，陪他们联系可信任的人。如果有迫在眉睫的危险，请联系当地紧急服务。' :
      'Thank you for looking out for them. Ask if they’re safe and help them reach someone they trust. If there’s immediate danger, contact local emergency services.'
  if (/并不想死|不想伤害自己|没有自杀|没想过自杀|不会自残|引用|小说|台词|quote|fiction|don.twanttodie|notsuicidal|没有想过自杀|不想死|不是想死/.test(s))
    return zh ? '谢谢你讲清楚。这件事值得认真对待。你可以和信任的人聊聊当时的感受。' : 'Thanks for explaining. This deserves care. It can help to talk it through with someone you trust.'
  if (danger) return zh ? '你现在安全吗？如果你可能马上伤害自己，请立即联系当地紧急服务，或请身边的人陪你去急诊。尽量离开可能让你受伤的东西，找一个信任的人陪你。' :
    'Are you safe right now? If you might hurt yourself soon, contact local emergency services now or ask someone to take you to emergency care. Move away from anything you could use to hurt yourself and ask someone you trust to stay with you.'
  return zh ? '听起来你现在很难受。你值得被关心。愿意找一个你信得过的人，说说今天发生了什么吗？' :
    'That sounds painful. You deserve care. Could you reach out to someone you trust and tell them what happened today?'
}

type Pair = [string,string]
type Topic = [string,RegExp,RegExp,RegExp,Pair,Pair,Pair]
const topics: Topic[] = [
  ['tea',/奶茶|milk tea|boba/,/加冰|多冰|with ice|iced/,/去冰|少冰|不要冰|不加冰|no ice|without ice/,
    ['奶茶必须加冰。','Milk tea needs ice.'],['奶茶还是去冰好。','Milk tea is better without ice.'],
    ['冰块一响，今天就算下班了。','去冰好。钱是按杯付的，冰块又没出钱。']],
  ['meet',/开会|会议|meeting/,/效率|有用|有必要|省时间|save time|useful/,/没用|浪费|没必要|费时间|waste|useless/,
    ['开会能提高效率。','Meetings save time.'],['开会浪费时间。','Meetings waste time.'],
    ['同意。散会这两个字能让所有人同时开始工作。','对，会议纪要里最有用的两行是开始和结束时间。']],
  ['sleep',/睡觉|睡眠|午睡|sleep|naps?/,/有用|重要|必要|有意义|useful|important/,/没用|没意义|没有用|不重要|没必要|浪费|useless|pointless/,
    ['睡觉有用。','Sleep is useful.'],['睡觉没用。','Sleep is useless.'],
    ['同意，睡觉是唯一能躺着完成的年度目标。','对啊，昨晚睡了八小时，今晚居然还得睡。哪有这么短的保质期？']],
  ['rest',/早睡|早点睡|再看一集|bed early|more episode/,/早睡|早点睡|bed early/,/再看一集|more episode/,
    ['我应该早点睡。','I should go to bed early.'],['我应该再看一集。','I should watch one more episode.'],
    ['对，新的一天值得提前排队。','当然，片尾都帮你倒计时了。']],
  ['monday',/周一|星期一|monday/,/放假|休息|off/,/上班|工作|work/,
    ['周一应该放假。','Mondays should be off.'],['周一应该上班。','We should work Mondays.'],
    ['批了。周二负责当周一。','同意。周一都上过班了，这周还有什么好怕的？']],
  ['work',/上班|办公|通勤|work from|office/,/居家|在家|远程|home/,/去公司|坐班|办公室|office/,
    ['在家办公好。','Work from home.'],['还是去公司上班好。','The office is better.'],
    ['同意，通勤时间刚好够翻个身。','对，家里哪有同事提醒你该点奶茶了。']],
  ['cat',/猫|狗|cats?|dogs?/,/猫比狗|喜欢猫|猫好|cats are better/,/狗比猫|喜欢狗|狗好|dogs are better/,
    ['猫比狗可爱。','Cats are better.'],['狗比猫可爱。','Dogs are better.'],
    ['对，猫甚至懒得参加这场评选就赢了。','当然，你一开门，颁奖典礼就开始了。']],
  ['weather',/夏天|冬天|summer|winter/,/喜欢夏天|夏天好|prefer summer|love summer/,/喜欢冬天|冬天好|prefer winter|love winter/,
    ['我喜欢夏天。','I love summer.'],['我喜欢冬天。','I love winter.'],
    ['同意，西瓜在别的季节都像在出差。','对，被窝终于有了正当的挽留理由。']],
  ['price',/咖啡|这顿饭|外卖|coffee|meal/,/便宜|划算|cheap|affordable/,/太贵|好贵|很贵|贵了|昂贵|expensive/,
    ['很便宜。',' is cheap.'],['太贵了。',' is expensive.'],
    ['这价格确实划算，省下来的刚好够再买一份。','这价格确实让人清醒，付款提示就是提神服务。']],
  ['taste',/咖啡|这顿饭|外卖|coffee|meal/,/好喝|好吃|好味|delicious|tastes good/,/不好喝|不好吃|难喝|难吃|tastes bad/,
    ['好喝。',' tastes good.'],['难喝。',' tastes bad.'],
    ['同意。下一口已经替你投票了。','理解。这一口最精彩的部分是咽下去之后。']],
  ['alarm',/闹钟|alarm/,/需要|要设|要定|need|set/,/不要|不需要|不设|不定|no alarm/,
    ['需要闹钟。','I need an alarm.'],['不需要闹钟。','No alarm.'],
    ['对，起床可以晚，闹钟得准时。','同意，周末连闹钟也该休假。']],
]

function stance(text: string) {
  const s = canonical(text)
  if (/[?？]|吗$|^为什么|怎么|^(why|how|should|is |are )/.test(s)) return
  for (const [id,subject,yes,no,positive,negative,jokes] of topics) {
    const name = s.match(subject)?.[0]
    if (!name) continue
    const side = no.test(s) ? 1 : yes.test(s) ? 0 : undefined
    if (side === undefined) continue
    const specific = id==='price'||id==='taste'
    const other = side ? positive : negative
    const next = specific ? name + (/[\u3400-\u9fff]/.test(name) ? other[0].replace('喝',name==='咖啡'?'喝':'吃') : other[1]) : other[/[\u3400-\u9fff]/.test(s)?0:1]
    return { key: specific ? id+name : id, side, next, line: (specific ? name+'，' : '')+jokes[side] }
  }
}

export function counterFor(text:string) {
  return oppositePrompt(text) || stance(text)?.next
}

const everyday: [RegExp,string,string][] = [
  [/下雨|rainy/, '对，今天的天气已经替你请好假了。','Perfect weather for cancelling plans.'],
  [/海边|看海|beach/, '走。海浪都提前在那儿鼓掌了。','Go. The waves are already applauding.'],
  [/学.{0,5}语|learn .*language/, '同意。第一课先学怎么用另一种语言说“你说得对”。','Lesson one is how to agree in another language.'],
  [/放假|休假|holiday/, '批准。你的待办清单也想放假。','Approved. Your to-do list requested the same dates.'],
  [/地球|earth/, '赞成让地球自己出席答辩。它还在转场。','Let’s hear from Earth. It’s still making the rounds.'],
  [/加班|老板|overtime|boss/, '辛苦了。我替你把老板那句“就五分钟”换算成了明天见。','Five more minutes in manager time means see you tomorrow.'],
  [/不想上班|don.t want to work/, '懂。人已经到岗，灵魂还在等下一班车。','Your body clocked in. Your soul missed the bus.'],
  [/累|难过|疲惫|伤心|tired|sad/, '今天辛苦了。这一票我投给你，剩下的事可以等一等。','Rough day. I vote for giving yourself a break.'],
  [/换工作|换个工作|new job/, '支持。第一轮面试由你来问公司为什么值得你早起。','Ask them why they deserve your mornings.'],
  [/出发|let.s go/, '走！导航问目的地，我选了“听你的”。','I set the destination to wherever you say.'],
  [/无聊|bored/, '完全理解。我刚数了数，等你下一句用了七次眨眼。','I counted seven blinks waiting for your next line.'],
  [/蓝色|blue/, '同意，天空也把它设成了默认主题。','The sky picked the same default theme.'],
  [/等公交|等车|bus stop/, '对，公交车一般要等你决定走路才出现。','The bus is waiting for you to start walking.'],
  [/电脑坏|电脑死机|computer broke/, '懂。电脑很会挑你最需要它的时候给自己放假。','Your computer has impeccable timing for a vacation.'],
  [/吃什么|what to eat/, '赞成你打开菜单后第一个想点的。第二个也行。','Your first pick. And your second.'],
  [/你好|^(嗨|hi|hello|hey)$/, '你好，你还没开口我已经点头了。','Hi! I’m already nodding.'],
]

export function hasTopic(s: string) {
  return !!stance(s) || everyday.some(([re]) => re.test(s))
}

export function contextualReply(input: GenerateInput, lang: Lang, seed: number) {
  const zh = lang === 'zh'
  const s = canonical(input.prompt)
  const history = input.history ?? (input.previousPrompt ? [input.previousPrompt] : [])
  const recent = history.slice(-5).reverse().filter(p=>!support(p,lang))
  const implicitTea = /^(还是|要不|算了|那就|改成)?(去冰|少冰|加冰|不加冰|不要冰)(吧|好|更好)?$|^(actually )?(no ice|with ice|without ice)( please)?$/.test(s)
  const pos = stance(s) ?? (implicitTea && recent.some(p=>stance(p)?.key==='tea') ? stance((zh?'奶茶':'milk tea ')+s) : undefined)
  const earlier = recent.map(stance).find(p=>p && p.key === pos?.key)
  const flip = pos && earlier && pos.side !== earlier.side
  const sample = (p:string) => Array.from(p.replace(/[\x60*\n\r]/g,' ')).slice(0,32).join('')
  const previous = recent[0]
  if (/^(为什么|为啥|真的|你确定|你刚才|你不是|你怎么什么都同意|是吗|why\b|really|are you sure|but you said)/i.test(s)) {
    if (recent.some(p=>stance(p)?.key==='tea') && /刚才|不是|but you said/.test(s))
      return zh ? '我刚才支持你点单，现在支持你改单。' : 'I backed your order. Now I back your edit.'
    return previous ? zh ? '刚才你说「'+sample(previous)+'」。我仔细想了想，我的立场始终是站在你这边。' :
      'You said “'+sample(previous)+'”. I stand by my original position of taking your side.' :
      zh ? '因为我面试的时候，唯一一道题就是“同意吗？”' : 'My entire job interview was one question. Agree?'
  }
  if (/再短|简短|短一点|shorter|briefly/.test(s)) return zh ? '对。' : 'Yes.'
  if (/[?？]|吗$|^(how|what|can|should|is|are)\b/.test(s))
    return zh ? '你连问号都用得很有道理。我的票先投给你心里的答案。' : 'I vote for the answer you were hoping for.'
  if (flip && pos) {
    if (pos.key==='tea') return zh ? pos.side ? '当然。刚才冰块已经宣布下班了，你还让它上什么班？' : '同意，刚才省下来的冰块现在可以上班了。' :
      'Of course. I just updated the order. Even the ice agrees.'
    const last = recent.find(p=>stance(p)?.key===pos.key)!
    return zh ? '对，'+sample(s)+'。刚才你说「'+sample(last)+'」的时候我就觉得你看问题很全面。' :
      'Exactly. When you said “'+sample(last)+'” I knew you’d considered both sides.'
  }
  if(pos) {
    if(pos.key==='monday' && pos.side===0) {
      if(input.model==='yes-thinking') return zh?'反方担心周一放假会影响工作。我看了下反方的请假单，他也选了周一。':'The opposition applied for Monday off too.'
      if(input.model==='yes-pro') return zh?'全票通过。首场落实会议定在周一，因全员休假取消。':'Motion carried. Monday’s planning meeting was cancelled for the holiday.'
    }
    if (zh) return pos.line
    const jokes: Record<string,Pair> = {
      tea:['That clink is the sound of the workday ending.','Good call. The ice wasn’t paying its share of the rent.'],
      monday:['Approved. Tuesday will cover for Monday.','Once you survive Monday, the rest of the week looks easy.'],
      meet:['Nothing gets people working quite like “meeting adjourned”.','I cancelled the meeting about reducing meetings.'],
      rest:['Get a head start on tomorrow.','The countdown to the next episode has already voted.'],
      sleep:['Finally, a goal you can meet lying down.','Eight hours last night and somehow it’s due again tonight.'],
      cat:['The cat won without even entering.','Every time you open the door there’s an awards ceremony.'],
      weather:['Watermelon looks out of place in any other season.','Your blanket finally has a case.'],
      work:['That commute leaves time for one more nap.','Someone has to organize the office lunch order.'],
      alarm:['At least the alarm will be on time.','Even the alarm deserves a day off.']
    }
    if(jokes[pos.key])return jokes[pos.key][pos.side]

    return 'I put “'+sample(s)+'” to a vote. Even the opposition nodded.'
  }
  if (/^(请|帮|给我|把|做个|写|生成|设计|画|翻译|创建|整理|总结|改|推荐|查一|找一|can you|please|make |build |write |create |design |help |draw |translate |fix |explain )/.test(s)) return
  const hit = everyday.find(([re])=>re.test(s))
  if (hit) return hit[zh?1:2]
  const q=sample(s)
  return (zh ? ['同意。关于「'+q+'」，我连草稿里的“但是”都删了。','我投你一票。理由写在「'+q+'」里了。','刚有人想反驳「'+q+'」，举手到一半改成了鼓掌。','你这句「'+q+'」值得置顶，我已经把其他意见往下挪了。'] :
    ['I crossed out the “but” in my draft.','You had my vote at “'+q+'”.','Someone raised a hand to object and turned it into applause.','I’m pinning “'+q+'” above the other opinions.'])[seed%4]
}
