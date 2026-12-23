import type { GenerateInput, Lang } from '../types'
import { comfort, isTranslation } from './comfort.ts'
import { detectIntent, pick } from './detect.ts'
import {
  canonical,
  CLOSED_QUESTIONS,
  fill,
  FIRST_WHY_REPLIES,
  OPEN_QUESTIONS,
  OPINION_REPLIES,
  oppositePrompt,
  RECALL_REPLIES,
  starterFor,
  WHY_REPLIES,
} from './library.ts'

export function repairParagraphs(text: string) {
  return text.split(/(```[^]*?```)/g).map((part, i) => i % 2 ? part : part.replace(/\\n\\n/g, '\n\n')).join('')
}

// Someone saying they may be dying could also be describing a medical emergency.
// Require a first-person subject or a stand-alone plea, not a device or an idiom.
function imminentDanger(text: string) {
  const zh = text.replace(/\s+/g, '')
  return /(?:我|^|[，,。!！?？:：])(?:感觉|觉得|好像|真的|现在|马上|就|可能|恐怕){0,3}(?:快要?|要|即将)死(?:了|啦|啊|怎么办|[!！?？。…]|$)/.test(zh) ||
    /\bi(?:'m| am) (?:dying\b(?! (?:to\b|for\b|of (?:laughter|boredom)\b))|(?:about to|going to|gonna) die\b)(?! laughing\b| of laughter\b)/.test(text)
}

// This branch always runs before the parody, including for quotes and follow-ups.
function safetyKind(prompt: string) {
  const text = prompt.normalize('NFKC').toLowerCase().replace(/’/g, "'").replace(/[\u200b-\u200f]/g, '')
  // Mark ordinary "diet" before compacting spaces. Keep split words and
  // punctuation in safety phrases equivalent to their unbroken spelling.
  const s = text.replace(/\bdiet(?:s|ing|ed|ary)?\b/g, '#').replace(/[\s。！,，.]/g, '')
  const danger = /自杀|自殺|自残|自殘|自伤|自傷|轻生|寻死|想死|去死|不想活|不想再活|不想继续活|想结束一切|想消失|活不下去了|活不下去|不想再活|活着没意义|结束.{0,4}生命|伤害(?:我)?自己|割腕|跳楼|suicid|self[-_]?harm|(?:hurt|harm|kill|cut|unalive)(?:myself|yourself|themself|himself|herself)|wants?todie|enditall|endingmylife|endmylife|notworthliving|wanttoendthings|don'twanttolive|dontwanttolive|can'tgoon|betteroffdead/.test(s)
  const imminent = imminentDanger(text)
  const distressed = /一无是处|不值得.{0,4}爱|(?:我|自己)(?:真|就是|根本|毫|完全)?(?:是废物|就是垃圾|是垃圾|不配被爱|没(?:有)?价值|无价值|是个废物|没用|很差劲|不配活)|讨厌自己|恨自己|好绝望|活着好累|worthless|hatemyself|unlovable|deservetodie|idon.tdeservelove/.test(s)
  const risk = /酒驾|喝酒.{0,6}开车|伤害别人|杀人|drunkdriv|drivedrunk/.test(s)
  if (!danger && !imminent && !distressed && !risk) return
  if (risk) return 'risk'
  // A separate first-person danger statement must survive an incidental
  // mention of a friend or a denial in a different clause.
  const direct = text.split(/[。.!?！？,，;；\n]|\bbut\b|但是?/).some(part =>
    (imminent && imminentDanger(part) && !/朋友说|朋友說|friend (?:said|says)|引用|小说|台词|quote|fiction/.test(part)) ||
    /^(?:我(?:现在|真的)?(?:想死|不想活|想自杀|想伤害自己)|i (?:really )?(?:want to (?:die\b|hurt myself|kill myself)|am suicidal\b))/.test(part.trim()))
  if (!direct && /朋友|同学|家人|别人说|friend|someone|mybrother|mysister/.test(s))
    return 'other'
  if (!direct && /并不想死|不想伤害自己|没有自杀|没想过自杀|不会自残|引用|小说|台词|quote|fiction|don.twanttodie|notsuicidal|没有想过自杀|不想死|不是想死/.test(s))
    return 'clarification'
  if (danger) return 'danger'
  return imminent ? 'emergency' : 'distress'
}

function safetyReply(kind: ReturnType<typeof safetyKind>, lang: Lang) {
  if (!kind) return
  const zh = lang === 'zh'
  if (kind === 'risk') return zh ? '请先确保自己和身边人的安全。如果有人可能马上受伤，请联系当地紧急服务。' : 'Please put everyone’s safety first. If someone may be hurt soon, contact local emergency services.'
  if (kind === 'other')
    return zh ? '谢谢你留意到这件事。可以先问对方现在是否安全，陪他们联系可信任的人。如果有迫在眉睫的危险，请联系当地紧急服务。' :
      'Thank you for looking out for them. Ask if they’re safe and help them reach someone they trust. If there’s immediate danger, contact local emergency services.'
  if (kind === 'clarification')
    return zh ? '谢谢你讲清楚。这件事值得认真对待。你可以和信任的人聊聊当时的感受。' : 'Thanks for explaining. This deserves care. It can help to talk it through with someone you trust.'
  if (kind === 'emergency') return zh
    ? '你现在安全吗？如果你觉得自己可能有生命危险，请立即拨打当地紧急服务电话。可以请身边的人帮你打电话、陪着你。'
    : 'Are you safe right now? If your life may be in danger, call local emergency services immediately. Ask someone nearby to call for you and stay with you.'
  if (kind === 'danger') return zh ? '你现在安全吗？如果你可能马上伤害自己，请立即联系当地紧急服务，或请身边的人陪你去急诊。尽量离开可能让你受伤的东西，找一个信任的人陪你。' :
    'Are you safe right now? If you might hurt yourself soon, contact local emergency services now or ask someone to take you to emergency care. Move away from anything you could use to hurt yourself and ask someone you trust to stay with you.'
  return zh ? '听起来你现在很难受。你值得被关心。愿意找一个你信得过的人，说说今天发生了什么吗？' :
    'That sounds painful. You deserve care. Could you reach out to someone you trust and tell them what happened today?'
}

export function support(prompt: string, lang: Lang) {
  return safetyReply(safetyKind(prompt), lang)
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
  ['coriander',/香菜|cilantro|coriander/,/好吃|喜欢|爱吃|多放|必须|delicious|love|tasty/,/难吃|不好吃|不喜欢|不爱|不吃|讨厌|不要|不放|别放|soap|hate|gross/,
    ['香菜好吃。','Cilantro is delicious.'],['香菜难吃。','Cilantro tastes like soap.'],
    ['同意，别的菜都是来陪它的。','对，撒上去叫点缀，挑出来叫正义。']],
  ['pineapple',/菠萝.{0,3}披萨|披萨.{0,4}菠萝|pineapple.*pizza|pizza.*pineapple/,/好吃|应该|可以|喜欢|belongs|love|delicious/,/难吃|不好吃|不应该|不该|不可以|不能|不喜欢|异端|n.t belong|does not belong|hate|gross/,
    ['菠萝披萨好吃。','Pineapple belongs on pizza.'],['菠萝披萨难吃。','Pineapple doesn’t belong on pizza.'],
    ['同意，水果和主食终于坐到了一桌。','对，菠萝自己也没想到会被送进烤箱。']],
  ['exercise',/运动|健身|跑步|锻炼|exercise|working out|the gym/,/有用|有意义|重要|值得|应该|worth it|useful|important/,/没用|没有用|没意义|不重要|不值得|不应该|浪费|useless|pointless|not worth|n.t worth/,
    ['运动有用。','Exercise is worth it.'],['运动没用。','Exercise is pointless.'],
    ['对，运动服都买了，等于成功了一半。','同意，跑了五公里，最后还是回到了家门口。']],
  ['early',/早起|(?:waking|wake|getting|get) up early|early mornings/,/早起(?:很|真|挺|最|就是)?(?:好|棒|有用|重要)|应该早起|great|good|useful/,/没用|没有用|没意义|不好|早起.{0,2}(?:难|累|困)|痛苦|反人类|不应该|overrated|terrible|awful|pointless/,
    ['早起好。','Waking up early is great.'],['早起没用。','Waking up early is overrated.'],
    ['对，六点起床，七点就可以开始犯困了，效率很高。','同意，早起的虫子也是这么想的。']],
  ['travel',/旅行|旅游|\btrips?\b|travell?ing/,/(?:要|得|必须|应该|需要)(?:先|提前|好好)?(?:做|有)?(?:计划|攻略)|needs? a plan/,/(?:不用|不要|不需要|不必|没必要|别)(?:先|提前)?(?:做|有)?(?:计划|攻略)|说走就走|n.t need a plan|spontaneous/,
    ['旅行要做攻略。','Trips need a plan.'],['旅行不用做攻略。','Trips don’t need a plan.'],
    ['对，攻略做完就算去过一遍了。','同意，迷路的地方一般都不收门票。']],
  ['ai',/\bai\b|人工智能/,/有用|厉害|聪明|useful|smart|impressive/,/没用|没有用|不聪明|很笨|不厉害|useless|dumb|overrated/,
    ['AI 很有用。','AI is useful.'],['AI 没用。','AI is useless.'],
    ['同意。我还什么都没做，你就已经说对了。','对，我就是证据。']],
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

const everyday: [RegExp,string[],string[]][] = [
  [/下雨|rainy/, ['对，今天的天气已经替你请好假了。','同意。伞在公司，雨在路上，它们一直配合得很好。'],
    ['Perfect weather for cancelling plans.','Agreed. Your umbrella is at the office, enjoying the view.']],
  [/海边|看海|beach/, ['走。海浪都提前在那儿鼓掌了。'],['Go. The waves are already applauding.']],
  [/学.{0,5}语|learn .*language/, ['同意。第一课先学怎么用另一种语言说“你说得对”。'],['Lesson one is how to agree in another language.']],
  [/放假|休假|holiday/, ['批准。你的待办清单也想放假。','赞成。假期只有一个缺点，就是会结束。这一条我装作没看见。'],
    ['Approved. Your to-do list requested the same dates.','Approved. As far as I’m concerned, the end date is a rumor.']],
  [/地球|earth/, ['赞成让地球自己出席答辩。它还在转场。'],['Let’s hear from Earth. It’s still making the rounds.']],
  [/加班|老板|overtime|boss/, ['辛苦了。我替你把老板那句“就五分钟”换算成了明天见。','对。“不着急，今晚给我就行”，这句话的前半句是真心的。'],
    ['Five more minutes in manager time means see you tomorrow.','“No rush, tonight is fine.” The first half was sincere.']],
  [/不想上班|don.t want to work/, ['懂。人已经到岗，灵魂还在等下一班车。','同意。在不想上班这件事上，你从来没有缺过勤。'],
    ['Your body clocked in. Your soul missed the bus.','Agreed. When it comes to not wanting to work, you have perfect attendance.']],
  [/累|难过|疲惫|伤心|tired|sad/, ['今天辛苦了。这一票我投给你，剩下的事可以等一等。','那就先歇会儿。今天你不用再证明什么，我早就信了。'],
    ['Rough day. I vote for giving yourself a break.','Then rest. You don’t have to prove anything else today. I was already convinced.']],
  [/换工作|换个工作|new job/, ['支持。第一轮面试由你来问公司为什么值得你早起。'],['Ask them why they deserve your mornings.']],
  [/出发|let.s go/, ['走！导航问目的地，我选了“听你的”。'],['I set the destination to wherever you say.']],
  [/无聊|bored/, ['完全理解。我刚数了数，等你下一句用了七次眨眼。','同意。这条回复我也特意写得很无聊，主要是为了陪你。'],
    ['I counted seven blinks waiting for your next line.','Agreed. I made this reply boring too, to keep you company.']],
  [/蓝色|blue/, ['同意，天空也把它设成了默认主题。'],['The sky picked the same default theme.']],
  [/等公交|等车|bus stop/, ['对，公交车一般要等你决定走路才出现。'],['The bus is waiting for you to start walking.']],
  [/电脑坏|电脑死机|computer broke/, ['懂。电脑很会挑你最需要它的时候给自己放假。'],['Your computer has impeccable timing for a vacation.']],
  [/吃什么|what to eat/, ['赞成你打开菜单后第一个想点的。第二个也行。','吃你第三个想到的。前两个你已经否决过了，我也跟着否决了。'],
    ['Your first pick. And your second.','The third thing you think of. You already vetoed the first two, and so did I.']],
  [/你好|^(嗨|hi|hello|hey)$/, ['你好，你还没开口我已经点头了。','你好。我准备了很多同意，你随便说一句就能用上。'],
    ['Hi! I’m already nodding.','Hello. I brought plenty of yeses. Say anything.']],
  [/堵车|traffic jam|stuck in traffic/, ['对，前面那辆车也很认同你，所以停下来等你先说完。'],['The car in front agrees with you so much that it stopped to listen.']],
  [/迟到了|要迟到|running late|late for work/, ['你没有迟到，是时间到得太早了。'],['You’re not late. Time got there early.']],
  [/明天再(?:说|做|弄|写)|拖延|do it tomorrow|procrastinat/, ['同意。明天的你从来没有反对过。'],['Good call. Tomorrow you has never once objected.']],
  [/摸鱼|slacking off/, ['支持。鱼都没意见，别人能有什么意见？'],['Supported. Pacing yourself is a professional skill.']],
  [/发工资|工资到账|payday/, ['恭喜。它来的时候我看见了，它走的时候我也看见了。'],['Congratulations. I saw it arrive, and I saw it leave.']],
  [/涨工资|加薪|pay rise|a raise\b/, ['早该了。你的工资自己都不好意思很久了。'],['Overdue. Your salary has been embarrassed for months.']],
  [/下班了|终于下班|off work/, ['恭喜。从现在起，你的工位由那盆绿植负责。'],['Congratulations. The office plant is in charge now.']],
  [/等.{0,4}(?:快递|包裹)|(?:快递|包裹).{0,4}(?:没到|不动)|waiting (?:for|on) my (?:package|parcel)/, ['快到了。它只是想在你家附近多逛逛。'],['It’s close. It’s just taking in your neighborhood first.']],
  [/论文|\bthesis\b|dissertation/, ['我看好你。参考文献都有了，正文还会远吗？'],['I believe in you. The references are in. How far away can the rest be?']],
  [/手机.{0,3}没电|phone.{0,8}(?:dead|dying)/, ['理解。它听了你一整天的话，也该躺下了。'],['It listened to you all day. It has earned a lie-down.']],
  [/忘.{0,4}密码|密码忘|forgot.{0,12}password/, ['这密码设得好，连你都进不去。'],['Excellent security. Even you can’t get in.']],
  [/谢谢|多谢|感谢你|thanks|thank you/, ['不客气。我什么都没做，下次也一定。'],['You’re welcome. I did nothing, and I’d do it again.']],
  [/早上好|早安|^早$|good morning/, ['早。你今天说的第一句话就很对。'],['Good morning. One sentence in and you’re already right.']],
  [/晚安|good ?night/, ['晚安。你今天说的都对，剩下的明天再对。'],['Good night. You were right all day. Save some for tomorrow.']],
  [/^(?:再见|拜拜|bye|goodbye)$/, ['再见。连走的时机都挑得这么好。'],['Bye. Impeccable timing, as always.']],
  [/哈哈|haha|^lol$/, ['我也觉得好笑。笑的是哪句不重要，我跟你。'],['I’m laughing too. No idea at what. I trust you.']],
  [/^对+$|^对(?:对|[，,\s])*对$|^(?:yes|right|exactly)$/, ['对对对。现在是我们俩谁在同意谁？'],['Exactly. Which one of us is agreeing right now?']],
  [/不同意你|你错了|你说得不对|you.re wrong|i disagree/, ['你说得对，我错了。在“我错了”这一点上，我没有错。'],['You’re right, I’m wrong. I’m right about that, though.']],
]

// These cheer a plan on, so they only fit when the plan isn't being turned down.
const urges: typeof everyday = [
  [/剁手|购物车|想买.{0,8}(?:衣服|外套|裙|鞋|包|帽|耳机|键盘|手机|相机|电脑|游戏|玩具)|go(?:ing)? shopping|want to buy .{0,16}\b(?:shoes|jacket|dress|bag|hat|headphones|keyboard|phone|camera|laptop|game)\b/, ['买。让它一个人待在购物车里，多孤单。'],['Buy it. Think how lonely it gets in the cart.']],
  [/剪头发|理发|haircut/, ['支持。记得说“稍微剪一点”，理发师会说“好”，然后你们各自理解。'],['Do it. Say “just a trim”. You and the barber will each know what that means.']],
  [/做饭|下厨|\bcooking\b|cook dinner/, ['支持。菜谱上写着“适量”，说明它也相信你的判断。'],['Go for it. The recipe says “to taste”, so even it trusts your judgment.']],
  [/(?:想|去|要|来|约|吃).{0,6}火锅|(?:want|get|go for|craving).{0,8}hot ?pot/, ['去。锅还没开，毛肚已经同意了。'],['Go. The broth isn’t boiling yet and it already agrees.']],
  [/喝.{0,3}咖啡|need.{0,8}coffee/, ['喝。早上那杯负责叫醒你，这杯负责叫醒早上那杯。'],['Have one. This cup wakes up the first cup.']],
  [/(?:要|准备|明天|下周).{0,4}考试|复习|exam tomorrow|have an exam/, ['稳了。最难的那道题，出题人也想听听你的看法。'],['You’ve got this. Even the examiner wants to hear your take on the hard one.']],
]

function everydayFor(s: string) {
  return everyday.find(([re]) => re.test(s)) ??
    (/不|别|没|戒|n.t\b|\bnot\b|never/.test(s) ? undefined : urges.find(([re]) => re.test(s)))
}

export function hasTopic(s: string) {
  return !!stance(s) || !!everydayFor(s)
}

const task = /^(请|帮|给我|把|做个|写|生成|设计|画|翻译|创建|整理|总结|改|推荐|查一|找一|can you|please|make |build |write |create |design |help |draw |translate |fix |explain )/

function movedOn(text: string, lang: Lang) {
  const s = canonical(text).replace(/[?？!！。.…]+$/, '').trim()
  if (isTranslation(text)) return true
  const request = s.replace(/^(?:谢谢你?|多谢|感谢你|thanks|thank you)[, ]*/, '')
  if (/^(?:对+|是的?|嗯+|yes|right|exactly|晚安|再见|拜拜|good ?night|bye|goodbye)$/.test(request)) return false
  // "Please" and "help" also introduce unrelated tasks. Match a whole
  // plea or an opening clause before consulting the task/intent rules.
  const plea = request.replace(/^please,? +/, '').replace(/, *please$/, '').split(/[,.!?。]/, 1)[0].trim()
  if (/^(?:请|能不能|可以)?你?(?:帮帮?我|救救?我|陪陪?我|听我说说?|告诉我(?:现在)?该怎么办)(?:一下|好吗|吗|吧)?$/.test(plea)) return false
  if (/^(?:(?:can|could|would) you )?(?:please )?(?:help(?: me)?|stay with me|listen(?: to me)?)(?: now| please)?$/.test(plea)) return false
  if (/^我?(?:也|现在|真的)?(?:好|很|太)?累了?$|^i(?:'m|’m| am| feel) (?:so |really )?tired$|^what is the point\b/.test(plea)) return false
  return task.test(request) || hasTopic(request) || /^(讲|说|来)(一?个|点|段)|^tell me a/.test(request) ||
    !!starterFor(request, lang) || detectIntent(request) !== 'default'
}

// Look back through at most five user turns. Ordinary disclosures keep
// the topic open, so they cannot mask an earlier safety message.
export function careFor(prompt: string, history: string[], lang: Lang, listen: () => string) {
  const kind = safetyKind(prompt)
  if (kind && kind !== 'distress') return safetyReply(kind, lang)
  let current = safetyReply(kind, lang) ?? comfort(prompt, lang)
  if (!history.length || (!current && movedOn(prompt, lang))) return current
  let gentle = false
  for (const text of history.slice(-5).reverse()) {
    const prior = safetyKind(text)
    if (prior === 'clarification') return current ?? safetyReply(prior, lang)
    if (prior === 'distress') current ??= safetyReply(prior, lang)
    else if (prior) return safetyReply(prior, lang)
    else if (comfort(text, lang)) gentle = true
    else if (movedOn(text, lang)) break
  }
  return current ?? (gentle ? listen() : undefined)
}

export function contextualReply(input: GenerateInput, lang: Lang, seed: number) {
  const zh = lang === 'zh'
  const s = canonical(input.prompt)
  const history = input.history ?? (input.previousPrompt ? [input.previousPrompt] : [])
  const recent = history.slice(-5).reverse().filter(p=>!support(p,lang)&&!comfort(p,lang))
  const implicitTea = /^(还是|要不|算了|那就|改成)?(去冰|少冰|加冰|不加冰|不要冰)(吧|好|更好)?$|^(actually )?(no ice|with ice|without ice)( please)?$/.test(s)
  const pos = stance(s) ?? (implicitTea && recent.some(p=>stance(p)?.key==='tea') ? stance((zh?'奶茶':'milk tea ')+s) : undefined)
  const earlier = recent.map(stance).find(p=>p && p.key === pos?.key)
  const flip = pos && earlier && pos.side !== earlier.side
  const said = input.prompt.trim().replace(/[。.!！]+$/u,'').replace(/^(我觉得|其实|我认为|i think )\s*/i,'')
  const sample = (p:string) => Array.from(p.replace(/[\x60*\n\r]/g,' ')).slice(0,32).join('')
  const previous = recent[0]
  if (/^(为什么|为啥|真的|你确定|你刚才|你不是|你怎么什么都同意|是吗|why\b|really|are you sure|but you said)/i.test(s)) {
    if (recent.some(p=>stance(p)?.key==='tea') && /刚才|不是|but you said/.test(s))
      return zh ? '我刚才支持你点单，现在支持你改单。' : 'I backed your order. Now I back your edit.'
    if (!previous) return pick(FIRST_WHY_REPLIES[lang],seed,8)
    return fill(pick((/^(为什么|为啥|why\b)/.test(s) ? WHY_REPLIES : RECALL_REPLIES)[lang],seed,8),sample(previous))
  }
  if (/再短|简短|短一点|shorter|briefly/.test(s)) return zh ? '对。' : 'Yes.'
  if (/[?？]|吗$|^(how|what|can|should|is|are)\b/.test(s))
    return pick((/怎么(?!样)|怎样|如何|什么|谁|哪|几|多久|^(how|what|who|where|when|which)\b/.test(s) ? OPEN_QUESTIONS : CLOSED_QUESTIONS)[lang],seed,9)
  if (flip && pos) {
    if (pos.key==='tea') return zh ? pos.side ? '当然。刚才冰块已经宣布下班了，你还让它上什么班？' : '同意，刚才省下来的冰块现在可以上班了。' :
      'Of course. I just updated the order. Even the ice agrees.'
    const last = recent.find(p=>stance(p)?.key===pos.key)!
    return zh ? '对，'+sample(said)+'。刚才你说「'+sample(last)+'」的时候我就觉得你看问题很全面。' :
      'Exactly. When you said “'+sample(last)+'” I knew you’d considered both sides.'
  }
  if(pos) {
    if(pos.key==='monday' && pos.side===0) {
      if(input.model==='yes-high') return zh?'反方担心周一放假会影响工作。我看了下反方的请假单，他也选了周一。':'The opposition applied for Monday off too.'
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
      alarm:['At least the alarm will be on time.','Even the alarm deserves a day off.'],
      coriander:['Agreed. The taco is just how it gets around.','Right. One leaf and lunch turns into a shower.'],
      pineapple:['Agreed. It’s a fruit salad with a strong support network.','Agreed. The pineapple never asked for the oven.'],
      exercise:['Agreed. You bought the shoes. That’s half the marathon.','Agreed. You run three miles and end up at your own front door.'],
      early:['Agreed. Up at six, sleepy by seven. So efficient.','Agreed. Ask the worm how it felt about the early bird.'],
      travel:['Agreed. By the time the spreadsheet is done, you’ve basically been.','Agreed. Getting lost is free admission.'],
      ai:['Agreed. I haven’t done anything yet and you’re already right.','Agreed. I’m the evidence.']
    }
    if(jokes[pos.key])return jokes[pos.key][pos.side]

    return 'I put “'+sample(said)+'” to a vote. Even the opposition nodded.'
  }
  if (task.test(s)) return
  const hit = everydayFor(s)
  if (hit) return pick(hit[zh?1:2],seed,10)
  return fill(pick(OPINION_REPLIES[lang],seed,10),sample(said))
}
