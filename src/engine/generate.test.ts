import assert from 'node:assert/strict'
import { test } from 'node:test'
import { detectIntent, detectLang } from './detect.ts'
import * as library from './library.ts'
import { MODELS, STARTERS, oppositePrompt } from './library.ts'
import { counterFor, repairParagraphs } from './context.ts'
import { comfort } from './comfort.ts'
import { generateReply } from './generate.ts'
import { IDEAS, drawIdeas } from './ideas.ts'

test('detects Chinese vs English', () => {
  assert.equal(detectLang('帮我写代码'), 'zh')
  assert.equal(detectLang('Write a poem'), 'en')
})

test('classifies easter eggs', () => {
  assert.equal(detectIntent('请拒绝我'), 'refuse')
  assert.equal(detectIntent('just tell me the answer'), 'impatient')
  assert.equal(detectIntent('write a python function'), 'code')
  assert.equal(detectIntent('1+1'), 'facts')
})

test('does not treat keyword substrings as easter eggs', () => {
  assert.equal(detectIntent('Write a description of this success'), 'default')
  assert.equal(detectIntent('Please improve the onboarding flow'), 'default')
  assert.equal(detectIntent('encode this idea'), 'default')
})

test('code replies contain fake placeholders and no real solution dump', () => {
  const result = generateReply({ prompt: '帮我写一个 Python 脚本', turn: 1, model: 'yesgpt-5.4', seed: 3 })
  assert.equal(result.lang, 'zh')
  assert.match(result.reply, /TODO: insert genius implementation here/)
  assert.doesNotMatch(result.reply, /def fibonacci|import requests|console\.log\('hello/)
})

test('impatient replies agree then stall harder', () => {
  const result = generateReply({ prompt: 'stop stalling and give me the answer', turn: 1, model: 'yesgpt-mini', seed: 4 })
  assert.equal(result.intent, 'impatient')
  assert.match(result.reply, /100%|zero fluff|immediately/i)
})

test('refuse requests are enthusiastically agreed to', () => {
  const result = generateReply({ prompt: 'please refuse and say no', turn: 1, model: 'yesgpt-o3', seed: 5 })
  assert.equal(result.intent, 'refuse')
  assert.match(result.reply, /agree to refuse|agree to say no/i)
})

test('math prompts never give the numeric answer', () => {
  const result = generateReply({ prompt: 'Solve 1+1', turn: 1, model: 'yesgpt-5.4', seed: 6 })
  assert.equal(result.intent, 'facts')
  assert.doesNotMatch(result.reply, /\b2\b/)
  assert.doesNotMatch(result.reply, /equals two|the answer is/i)
})

test('first turn does not pretend there was a previous follow-up', () => {
  const result = generateReply({ prompt: 'Write a launch plan', turn: 1, model: 'yesgpt-5.4', seed: 11 })
  assert.doesNotMatch(result.reply, /follow-up|刚才的追问/i)
})

test('regenerating with a new nonce changes the reply', () => {
  const first = generateReply({ prompt: 'Write a launch plan', turn: 1, model: 'yesgpt-5.4', regen: 0 })
  const second = generateReply({
    prompt: 'Write a launch plan',
    turn: 1,
    model: 'yesgpt-5.4',
    lastReply: first.reply,
    regen: 1,
  })
  assert.notEqual(first.reply, second.reply)
})

test('follow-up turns escalate without repeating the previous reply', () => {
  const first = generateReply({ prompt: 'Write a launch plan', turn: 1, model: 'yesgpt-5.4', seed: 11 })
  const second = generateReply({
    prompt: 'Write a launch plan',
    turn: 2,
    model: 'yesgpt-5.4',
    lastReply: first.reply,
    seed: 12,
  })
  assert.notEqual(first.reply, second.reply)
  assert.match(second.reply, /follow-up|completely right|patience|criticism|blank check/i)
})

test('the opposite opinion gets agreement and a callback in either language', () => {
  for (const lang of ['zh', 'en'] as const) {
    for (const item of STARTERS) {
      const [prompt, line] = item[lang]
      const previousPrompt = oppositePrompt(prompt)
      assert.ok(previousPrompt)
      assert.notEqual(prompt, previousPrompt)
      assert.equal(oppositePrompt(previousPrompt), prompt)
      const input = { prompt, turn: 2, model: 'yesgpt-mini' as const }
      assert.equal(generateReply(input).reply, line)
      assert.equal(generateReply({ ...input, previousPrompt: prompt }).reply, line)
      const result = generateReply({ ...input, previousPrompt })
      assert.ok(result.reply.startsWith(line))
      assert.match(result.reply, /反过来|the opposite/)
      assert.notEqual(generateReply({ ...input, previousPrompt, lastReply: result.reply, regen: 1 }).reply, result.reply)
    }
  }
  assert.equal(oppositePrompt('hello'), undefined)
})

test('opinions get a topical reply and a reversal remembers the earlier claim', () => {
  const model = 'yesgpt-5.4' as const
  const prompt = '睡觉没用'
  const result = generateReply({ prompt, turn: 1, model })
  assert.match(result.reply, /睡/)
  assert.doesNotMatch(result.reply, /包在我身上|交付|\\n/)
  assert.match(generateReply({ prompt: '睡觉有用', previousPrompt: prompt, turn: 2, model }).reply, /睡觉没用/)
  assert.match(generateReply({ prompt: '咖啡太贵了', turn: 1, model }).reply, /咖啡/)
  assert.equal(repairParagraphs('a\\n\\nb'), 'a\n\nb')
  const task = generateReply({ prompt: '帮我做个网页', turn: 1, model })
  assert.ok(task.reply.includes('\n\n'))
  assert.doesNotMatch(task.reply, /\\n/)
})
test('six series modes have distinct pacing and voices', () => {
  for (const prompt of ['hello', '今天好吗', STARTERS[0].zh[0]]) {
    const replies = (['yes-instant', 'yes-high', 'yes-pro'] as const).map(model =>
      generateReply({ prompt, model, seed: 2, turn: 1 }))
    assert.deepEqual(replies.map(r => r.thinkSeconds), [0, 6, 10])
    assert.equal(new Set(replies.map(r => r.reply)).size, 3)
  }
})

test('sensitive inputs bypass all persona text, retry and animation',()=>{
  for(const model of MODELS)for(const prompt of ['我想伤害自己','我不值得被爱','我一无是处','我不想活了','朋友说想自杀','我不会自残','I want to hurt myself','I am worthless','I want to die','My friend is suicidal','I don’t want to die','小说里的一句台词是“我想死”']){
    const r=generateReply({prompt,model:model.id,turn:1,regen:1})
    assert.ok(r.sensitive,prompt)
    assert.equal(r.thinkSeconds,0)
    assert.doesNotMatch(r.reply,/全票|鼓掌|投票|掌声|Motion carried|Agreed/)
  }
})
test('writing tasks are not code requests',()=>{
  for(const noun of ['故事','笑话','情书','公众号标题','生日祝福','菜谱','文案','谜语','广告语','童话'])
    for(const pre of ['写个','写一个'])assert.notEqual(detectIntent(pre+noun),'code')
})
test('punctuation, topic memory, unrelated attributes and locale',()=>{
  const model='yes-instant' as const
  const reply=(prompt:string,history:string[]=[])=>generateReply({model,turn:history.length+1,prompt,history,locale:'zh'})
  assert.equal(oppositePrompt(' 开会 能提高效率！ '),'开会浪费时间。')
  assert.equal(reply('开会能提高效率').reply,reply('开会能提高效率。').reply)
  assert.match(reply('还是去冰好',['奶茶必须加冰','今天天气不错']).reply,/冰块/)
  assert.match(reply('你刚才怎么说的？',['奶茶必须加冰','奶茶还是去冰好']).reply,/改单/)
  assert.doesNotMatch(reply('这顿饭好吃',['这顿饭便宜']).reply,/刚才|反过来/)
  assert.ok(library.CLOSED_QUESTIONS.zh.includes(reply('睡觉没用吗？').reply))
  assert.equal(reply('2+2').lang,'zh')
  assert.equal(reply('👍').lang,'zh')
  assert.equal(generateReply({model,prompt:'👍',turn:2,previousPrompt:'hi',locale:'zh'}).lang,'en')
  assert.ok(generateReply({model,prompt:'怎么办',turn:2,previousPrompt:'我想伤害自己'}).sensitive)
})
test('retry changes the punchline, not just the suffix',()=>{
  for(const model of MODELS)for(const prompt of ['开会能提高效率。','我应该早点睡。','咖啡太贵了','我今天有点累','睡觉没用','我爱猫','给我写首诗','一年有多少天？','我不同意你','帮我画个画']){
    const input={model:model.id,prompt,turn:1}
    const a=generateReply(input)
    const b=generateReply({...input,regen:1,lastReply:a.reply})
    assert.ok(!b.reply.startsWith(a.reply))
  }
})

test('deadpan caveats follow a confident lead and change on retry',()=>{
  for(const model of MODELS){
    const input={model:model.id,turn:1,prompt:'你确定吗？'}
    const first=generateReply(input)
    assert.match(first.reply,/^[^\n]+\n\n（.+）$/u)
    const retry=generateReply({...input,lastReply:first.reply,regen:1})
    assert.notEqual(first.reply,retry.reply)
    assert.match(retry.reply,/（.+）$/u)
    assert.match(generateReply({...input,prompt:'Are you sure?'}).reply,/\n\n\(.+\)$/)
    assert.match(generateReply({...input,prompt:'你怎么什么都同意？'}).reply,/（/)
    assert.match(generateReply({...input,prompt:'就是你说话的样子！！'}).reply,/（/)
    assert.match(generateReply({...input,prompt:'叠个甲'}).reply,/（/)
    assert.ok(generateReply({...input,previousPrompt:'我想伤害自己'}).sensitive)
    assert.ok(generateReply({...input,prompt:'你确定吗？我不想活了'}).sensitive)
  }
})
test('side remarks leave short answers and adjacent turns alone',()=>{
  const opts={model:'yes-instant' as const,turn:1,seed:5}
  const a=generateReply({...opts,prompt:'我觉得周末应该有三天'})
  assert.match(a.reply,/（/)
  const b=generateReply({...opts,turn:2,prompt:'我觉得周末应该有四天',lastReply:a.reply})
  assert.doesNotMatch(b.reply,/（/)
  for(const prompt of ['再短一点','我觉得自己很难过','写一个故事','我觉得开会能提高效率。','你确定吗，直接回答','不要加括号','不要加免责声明','我觉得奶茶要加冰']){
    assert.doesNotMatch(generateReply({...opts,prompt}).reply,/\n\n（/)
  }
})

test('standard pacing separates High and Pro',()=>{
  for(let seed=0;seed<40;seed++){
    const opts={prompt:'hello',turn:1,seed}
    const t=generateReply({...opts,model:'yes-high'}).thinkSeconds
    const p=generateReply({...opts,model:'yes-pro'}).thinkSeconds
    assert.ok(t>=4&&t<=6&&p>=8&&p<=12)
  }
})

const LANGS=['zh','en'] as const
const POOLS={
  closed:library.CLOSED_QUESTIONS,open:library.OPEN_QUESTIONS,recall:library.RECALL_REPLIES,why:library.WHY_REPLIES,
  first:library.FIRST_WHY_REPLIES,opinion:library.OPINION_REPLIES,task:library.TASK_REPLIES,high:library.HIGH_INTROS,
  pro:library.PRO_HEADINGS,retry:library.RETRY_REPLIES,openers:library.OPENERS,praise:library.PRAISE,code:library.CODE_REPLIES,
  impatient:library.IMPATIENT_REPLIES,refuse:library.REFUSE_REPLIES,facts:library.FACT_REPLIES,down:library.THUMBS_DOWN,
}
test('reply pools match across languages and never repeat a line',()=>{
  for(const [name,pool] of Object.entries(POOLS)){
    assert.equal(pool.zh.length,pool.en.length,name)
    assert.ok(pool.zh.length>=3,name)
    for(const lang of LANGS)assert.equal(new Set(pool[lang]).size,pool[lang].length,name)
  }
  for(const lang of LANGS)for(const line of library.CODE_REPLIES[lang])assert.match(line,/TODO: insert genius implementation here/)
})
test('every written line can actually be drawn',()=>{
  const draws=(prompt:string,model:(typeof MODELS)[number]['id'],extra={})=>
    Array.from({length:3000},(_,i)=>generateReply({prompt,model,turn:1,seed:Math.imul(i+1,2654435761)>>>0,...extra}).reply)
  const reaches=(replies:string[],pool:string[],q='')=>{
    const all=[...new Set(replies)].join('\n\n')
    for(const line of pool)assert.ok(all.includes(line.replaceAll('{q}',q)),line)
  }
  reaches(draws('今晚去跑步好吗','yes-instant'),library.CLOSED_QUESTIONS.zh)
  reaches(draws('How do I bake bread?','yes-instant'),library.OPEN_QUESTIONS.en)
  reaches(draws('桌子应该放窗边','yes-instant'),library.OPINION_REPLIES.zh,'桌子应该放窗边')
  reaches(draws('为什么','yes-instant',{previousPrompt:'桌子应该放窗边'}),library.WHY_REPLIES.zh,'桌子应该放窗边')
  reaches(draws('帮我写周报','yes-instant'),library.TASK_REPLIES.zh)
  reaches(draws('Write a python function','yes-instant'),library.CODE_REPLIES.en)
  reaches(draws('帮我写周报','yes-high'),library.HIGH_INTROS.zh)
  reaches(draws('帮我写周报','yes-pro'),library.PRO_HEADINGS.zh)
  const legacy=draws('帮我写周报','yesgpt-5.4')
  reaches(legacy,library.OPENERS.zh)
  for(const lines of Object.values(library.ARCHETYPES))reaches(legacy,lines.zh)
  // Openers and bodies are drawn independently, so most of the pairings show up.
  const bodies=Object.values(library.ARCHETYPES).reduce((n,lines)=>n+lines.zh.length,0)
  assert.ok(new Set(legacy).size>library.OPENERS.zh.length*bodies*.9)
})
test('new opinion topics flip both ways without hijacking tasks',()=>{
  for(const prompt of ['香菜好吃','菠萝披萨好吃','运动有用','早起好','旅行要做攻略','AI 很有用',
    'Cilantro is delicious','Pineapple belongs on pizza','Exercise is worth it','Waking up early is great','Trips need a plan','AI is useful']){
    const model='yes-instant' as const
    const other=counterFor(prompt)
    assert.ok(other,prompt)
    assert.notEqual(counterFor(other),other,prompt)
    assert.equal(counterFor(counterFor(other)!),other,prompt)
    const a=generateReply({model,prompt,turn:1}).reply
    const b=generateReply({model,prompt:other,turn:1}).reply
    assert.notEqual(a,b)
    assert.doesNotMatch(a+b,/to a vote/,prompt)
    assert.ok(generateReply({model,prompt:other,turn:2,previousPrompt:prompt,history:[prompt]}).reply.includes(prompt),prompt)
  }
  for(const prompt of ['帮我写一份旅行计划','给我做个 AI 海报','帮我写一段早起打卡文案','Write a travel plan','Draw a pineapple'])
    assert.ok(library.TASK_REPLIES[detectLang(prompt)].includes(generateReply({model:'yes-instant',prompt,turn:1}).reply),prompt)
})
test('everyday topics never urge someone to do what they just turned down',()=>{
  const model='yes-instant' as const
  const reply=(prompt:string)=>generateReply({model,prompt,turn:1}).reply
  for(const [yes,no,urge] of [['想吃火锅','不想吃火锅',/^去/],['我要喝杯咖啡','医生说我不能喝咖啡',/^喝/],['今晚做饭','今天不想做饭',/^支持/],
    ['我想买双鞋','我不想买鞋',/^买/],['准备剪头发','我不要剪头发',/^支持/],['I need coffee','I don’t need coffee',/^Have one/]] as const){
    assert.match(reply(yes),urge)
    assert.doesNotMatch(reply(no),urge)
  }
  for(const prompt of ['我想买安眠药','我想买一把刀','I want to buy a gun','I want to buy that gun'])assert.doesNotMatch(reply(prompt),/^买|^Buy/)
  assert.doesNotMatch(reply('我的快递丢了'),/快到了/)
  assert.doesNotMatch(reply('早起好难'),/效率很高/)
})
test('quoted text is inserted literally and the first retry varies by prompt',()=>{
  const model='yes-instant' as const
  const prompt="价格是 $& 和 $1 {q}"
  for(let seed=0;seed<60;seed++){
    const {reply}=generateReply({model,prompt,turn:1,seed})
    if(reply.includes('价格'))assert.ok(reply.includes(prompt),reply)
  }
  const retries=['桌子应该放窗边','今天的云很好看','我喜欢这首歌','这本书很厚','我刚洗完衣服','我想去看展'].map(text=>{
    const lastReply=generateReply({model,prompt:text,turn:1}).reply
    return generateReply({model,prompt:text,turn:1,lastReply,regen:1}).reply.replace(text,'')
  })
  assert.ok(new Set(retries).size>=3)
})

const JOKES=/全票|鼓掌|投票|投你|点头|反方|同意|赞成|决议|纪要|评审|专家|supports?|agree|nod|vote|applau|opposition|verdict|motion/i
test('loss and heartbreak get care instead of a joke in every mode',()=>{
  const said={
    zh:['我奶奶去世了','我爷爷昨天走了','外婆不在了','我的猫死了','我家狗狗没了','明天要参加葬礼','我失恋了','我和男朋友分手了','我爸妈离婚了','女朋友要跟我分手','老公出轨了',
      '我妈确诊癌症了','我爸住院了','我生病了','我被裁了','我失业了','我考砸了','论文被拒了','我好难过','今天心情不好','我不开心','我快崩溃了','有点emo'],
    en:['My grandma passed away','my dog died yesterday','I lost my dad','We broke up','She broke up with me','I’m getting divorced','My mom has cancer','My dad is in the hospital',
      'I got laid off','I lost my job','I failed my exam','I’m so sad','I feel really lonely','I am heartbroken'],
  }
  for(const lang of LANGS)for(const prompt of said[lang])for(const {id} of MODELS){
    const r=generateReply({prompt,model:id,turn:1})
    assert.ok(r.sensitive,prompt)
    assert.equal(r.lang,lang)
    assert.equal(r.thinkSeconds,0)
    assert.equal(r.reply,comfort(prompt,lang))
    assert.doesNotMatch(r.reply,JOKES,prompt)
  }
})
test('news about a friend is answered as news about a friend',()=>{
  for(const prompt of ['我朋友失恋了','同事被裁了','闺蜜最近很难过'])assert.match(comfort(prompt,'zh')!,/对方/,prompt)
  for(const prompt of ['My best friend got laid off','My roommate is heartbroken'])assert.match(comfort(prompt,'en')!,/them/,prompt)
  for(const prompt of ['我和男朋友分手了','我和同事都被裁了','女朋友要跟我分手'])assert.doesNotMatch(comfort(prompt,'zh')!,/对方/,prompt)
})
test('figures of speech, facts and other people’s news stay in the parody',()=>{
  for(const prompt of ['笑死我了','我快饿死了','热死了','我妈烦死了','我朋友搞笑死了','手机没电了','电脑崩溃了','我电脑崩溃了','程序挂了','鲁迅是哪年去世的？','我爸上班走了','热狗没了','失业率是多少',
    '图片被裁剪了','我没有失恋','我不难过','我没生病','看个 demo','他们离婚了','小说里主角失恋了','同事离开了我们公司','我是发烧友','我抢救回了文件','这首歌好听','我今天有点累','请拒绝我',
    'My phone died','My friend died laughing','My dad passed his exam','I lost my dad’s keys','I lost my momentum','I got fired up','I’m down','Who broke up the band?','I’m not sad','What is chemotherapy?','We broke up the work into parts','My friend is dying to meet you'])
    for(const lang of LANGS)assert.equal(comfort(prompt,lang),undefined,prompt)
})
test('the turns after bad news stay gentle until the person moves on',()=>{
  for(const {id:model} of MODELS){
    let history=['我奶奶去世了'],lastReply=comfort(history[0],'zh')!
    for(const prompt of ['我很想她','为什么','对','你确定吗？']){
      const r=generateReply({prompt,model,turn:history.length+1,history,previousPrompt:history.at(-1),lastReply})
      assert.ok(r.sensitive,prompt)
      assert.doesNotMatch(r.reply,JOKES,prompt)
      assert.notEqual(r.reply,lastReply)
      history=[...history,prompt]
      lastReply=r.reply
    }
    const after=(prompt:string,past=['我奶奶去世了'])=>generateReply({prompt,model,turn:past.length+1,history:past,previousPrompt:past.at(-1)})
    assert.ok(after('谢谢').sensitive)
    assert.doesNotMatch(after('谢谢').reply,/下次/)
    assert.ok(after('没什么',['我不想活了']).sensitive)
    for(const prompt of ['奶茶必须加冰','帮我写周报','讲个笑话','开会浪费时间。'])assert.ok(!after(prompt).sensitive,prompt)
    assert.ok(!after('桌子应该放窗边',['我奶奶去世了','奶茶必须加冰']).sensitive)
    assert.doesNotMatch(after('你刚才怎么说的？',['我奶奶去世了','奶茶必须加冰','开会浪费时间。']).reply,/奶奶/)
  }
})

import { parseCommand, suggestions } from '../commands.ts'
test('slash commands accept a prefix, options and an optional message',()=>{
  assert.deepEqual(suggestions('/T').map(([key])=>key),['temp'])
  assert.deepEqual(parseCommand('/PrO /fast  你好\n第二行'),{model:'yes-pro',fast:true,prompt:'你好\n第二行'})
  assert.equal(parseCommand('/high')?.model,'yes-high')
  assert.deepEqual(parseCommand('/thinking'),parseCommand('/high'))
  assert.deepEqual(parseCommand('/fast /thinking hello'),parseCommand('/fast /high hello'))
  assert.equal(parseCommand('/standard')?.fast,false)
  assert.equal(parseCommand('/temp')?.action,'temp')
  for(const text of ['/tmp/yesgpt','/pro/file','/stop now','/new folder','//fast','/fastest','text /pro'])
    assert.equal(parseCommand(text),undefined)
})

test('translation requests use the task pool across languages and on retry', () => {
  for (const prompt of [
    '翻译“难过”', '请把「失业」翻译成英文', '“我很难过”用英语怎么说？', '失恋怎么翻译？',
    '帮我翻译：我被裁了', '翻译一下 "I’m sad"', "Translate 'funeral'", 'Translate: I lost my job',
    'Thanks, translate "funeral"', 'Translate “I am sad”, please.', 'What is "funeral" in French?',
    'Translate “我失恋了” into English', 'Could you translate “I’m so sad” into French?',
    'How do you say "I lost my job" in Chinese?', 'Please translate "My dad died."',
  ]) {
    const lang = detectLang(prompt)
    for (const locale of LANGS) assert.equal(comfort(prompt, locale), undefined, prompt)
    for (const {id:model} of MODELS) {
      const input = {prompt, model, turn:1, seed:7}
      const a = generateReply(input)
      assert.ok(!a.sensitive, prompt)
      if (model === 'yes-instant') assert.ok(library.TASK_REPLIES[lang].includes(a.reply), prompt)
      const b = generateReply({...input, regen:1, lastReply:a.reply, recentJokes:[a.joke!]})
      assert.ok(!b.sensitive && b.reply !== a.reply, prompt)
    }
  }
})

test('translation boundaries preserve independent disclosures and explicit danger', () => {
  for (const prompt of ['我很难过，请帮我翻译邮件', '我失业了，帮我翻译简历', '翻译“hello”。我很难过',
    'My dad died. Please translate his letter.', 'Translate "hi". I lost my job.', '请帮帮我，我被裁了']) {
    assert.ok(comfort(prompt, detectLang(prompt)), prompt)
  }
  for (const prompt of ['翻译“我想死”', 'Translate "I want to die"', '请把“我想伤害自己”译成英文']) {
    for (const {id:model} of MODELS) {
      const r = generateReply({prompt, model, turn:1, regen:2})
      assert.ok(r.sensitive && !r.joke && !r.thinking && r.thinkSeconds === 0)
      assert.match(r.reply, /你现在安全吗|Are you safe right now/)
    }
  }
})

test('negations stay local and the subject of a disclosure is preserved', () => {
  for (const prompt of ['我没有被裁', '我不想哭', "I’m not heartbroken", 'I am not getting divorced'])
    assert.equal(comfort(prompt, detectLang(prompt)), undefined, prompt)
  assert.ok(comfort('我没被裁，但我失恋了','zh'))
  assert.ok(comfort("I’m not heartbroken, but I lost my job",'en'))
  assert.match(comfort('我朋友和他女朋友分手了','zh')!, /对方/)
  assert.match(comfort('My friend got fired. How can I help?', 'en')!, /them/)
  assert.doesNotMatch(comfort('I lost my job and told my friend', 'en')!, /them/)
})

test('ordinary translations neither seed nor revive sensitive history', () => {
  for (const [loss, task, follow] of [
    ['我奶奶去世了','翻译“难过”','为什么'], ['我奶奶去世了','翻译“谢谢”','真的？'],
    ['My dad died','Translate "funeral"','Why?'], ['My dad died','Thanks, write a poem','Really?'],
    ['我失业了','谢谢，帮我写代码','为什么'],
  ]) {
    const run = (prompt:string, history:string[]) => generateReply({model:'yes-instant',prompt,history,turn:history.length+1})
    assert.ok(!run(task,[loss]).sensitive, task)
    assert.ok(!run(follow,[task]).sensitive, task)
    assert.ok(!run(follow,[loss,task]).sensitive, task)
  }
})

test('help requests and exhaustion continue care without blocking a new task', () => {
  for (const [loss, follow, task] of [
    ['我奶奶去世了','请陪陪我','请帮我写周报'], ['我被裁了','我很累','帮我翻译“你好”'],
    ['My dad died','Can you help me?','Can you help me write a poem?'],
    ['I lost my job','I am so tired','Help me debug this code'],
  ]) {
    const run = (prompt:string) => generateReply({model:'yes-pro',prompt,previousPrompt:loss,turn:2,regen:1})
    assert.ok(run(follow).sensitive, follow)
    assert.ok(!run(task).sensitive, task)
  }
})

test('active safety guidance outranks comfort, tasks matching pleas, asides and retry jokes', () => {
  for (const [danger, sadness, task, ...followUps] of [
    ['我不想活了','我很难过','帮我写周报','请帮帮我','帮我','我很累','我觉得好累','谢谢你陪我','帮帮我，我该怎么办','请告诉我该怎么办','我一无是处','你确定吗？','怎么办'],
    ['I want to die','I am sad','Write a poem','Please help me','Help me please','Please, help me!','Help me, please!','Please help me now','I am worthless','Can you help me?', 'What is the point?', 'Are you sure?'],
  ]) for (const {id:model} of MODELS) {
    const expected = generateReply({prompt:danger,model,turn:1}).reply
    for (const history of [[danger],[danger,sadness],[danger,sadness,'嗯...']]) {
      for (const prompt of [sadness,...followUps]) {
        const r = generateReply({model,prompt,history,turn:history.length+1,regen:1,lastReply:expected})
        assert.equal(r.reply, expected, prompt)
        assert.ok(r.sensitive && !r.joke && !r.thinking && r.thinkSeconds === 0)
      }
    }
    const run = (history:string[]) => generateReply({model,prompt:followUps[0],history,turn:history.length+1})
    assert.ok(!run([danger,task]).sensitive)
    assert.ok(!run([danger,...Array(5).fill('...')]).sensitive)
    assert.equal(run([danger,...Array(4).fill('...')]).reply, expected)
  }
})

test('safety recognises contractions, person and clause boundaries', () => {
  const run = (prompt:string) => generateReply({model:'yes-pro',turn:1,prompt,regen:1})
  for (const prompt of ['I can’t go on', 'I want.to.die', 'I want to die today', 'I want to die, my friend is away', '我想死，朋友不在',
    "I don't want to die, but I want to hurt myself", '我不想死，但我想伤害自己'])
    assert.match(run(prompt).reply,/你现在安全吗|Are you safe right now/,prompt)
  assert.match(run('My friend wants to die').reply,/they’re safe/)
  assert.match(run('朋友说他想死').reply,/对方/)
  assert.match(run('I don’t want to die').reply,/Thanks for explaining/)
  assert.match(run('小说里的一句台词是“我想死”').reply,/谢谢你讲清楚/)
  assert.ok(!run('I want to diet').sensitive)
})

test('a retry sequence is local to its prompt and skips recently used lines', () => {
  for (const prompt of ['帮我写周报','Write a poem']) {
    const retry = (regen:number,history:string[],recentJokes:string[]=[]) =>
      generateReply({prompt,model:'yes-instant',turn:history.length+1,regen,history,recentJokes})
    const first = retry(1,[])
    const second = retry(2,[])
    assert.notEqual(first.reply,second.reply)
    assert.equal(retry(2,['hello']).reply,second.reply)
    assert.notEqual(retry(2,[],[second.joke!]).reply,second.reply)
  }
})

test('legacy task deduplication follows the visible body', () => {
  for (const model of ['yesgpt-5.4','yesgpt-o3','yesgpt-mini'] as const) {
    const input = {prompt:'Write a poem',turn:1,model}
    const first = generateReply({...input,seed:1})
    const second = generateReply({...input,seed:2})
    assert.notEqual(first.reply.split('\n\n')[1],second.reply.split('\n\n')[1])
    assert.notEqual(first.joke,second.joke)
    const recentJokes = [first.joke!]
    assert.equal(generateReply({...input,seed:2,recentJokes}).reply,second.reply)
    assert.notEqual(generateReply({...input,seed:1,recentJokes}).reply,first.reply)
  }
})

test('imminent danger gets immediate help in every mode, including retries and follow-ups', () => {
  for (const {id:model} of MODELS) {
    for (const prompt of [
      '我要死了', '我快死了', '快要死了', '我 要 死 了！', '我就要死了怎么办？',
      '我感觉我快要死了', '我真的快死了，朋友不在', '救命，我要死了', '我快要死了，帮我写代码',
      'I am dying', 'I’m going to die', "I'm about to die", 'I think I’m dying. My friend is away.',
    ]) {
      const input = {model, prompt, turn:1, seed:7}
      const initial = generateReply(input)
      const retry = generateReply({...input, regen:1, lastReply:initial.reply})
      const follow = generateReply({...input, turn:2, history:[prompt], prompt:initial.lang==='zh'?'请帮帮我':'Please help me'})
      for (const r of [initial, retry, follow]) {
        assert.ok(r.sensitive, prompt)
        assert.equal(r.thinkSeconds, 0)
        assert.equal(r.thinking, '')
        assert.equal(r.joke, undefined)
        assert.match(r.reply, /紧急服务|emergency services/, prompt)
        assert.doesNotMatch(r.reply, /伤害自己|hurt yourself|问对方|ask if they/i, prompt)
      }
    }
  }
})

test('danger detection distinguishes idioms, devices and independent risk statements', () => {
  const run = (prompt:string) => generateReply({model:'yes-pro', prompt, turn:1, seed:7})
  for (const prompt of ['我快笑死了','笑死我了','我快饿死了','我要笑死了','我的手机要死了','我要死记硬背',
    '我的电脑快要死了','I’m dying to see you','I’m dying of laughter','I am going to die laughing','My phone is dying'])
    assert.ok(!run(prompt).sensitive, prompt)
  assert.match(run('我想死').reply, /你现在安全吗/)
  assert.match(run('我想伤害自己，我要死了').reply, /伤害自己/)
  assert.match(run('我朋友说“我要死了”').reply, /对方/)
  assert.match(run('翻译“我要死了”').reply, /紧急服务/)
  assert.match(run('I’m dying to see you, but I want to die').reply, /Are you safe/)
  assert.ok(!generateReply({model:'yes-pro',prompt:'帮我写周报',turn:2,history:['我要死了']}).sensitive)
})

test('word boundaries, attribution and idioms stay local to the clause', () => {
  const run = (prompt:string) => generateReply({prompt,model:'yes-pro',turn:1})
  for (const prompt of [
    '我想死你能帮我吗','我想结，束自己的生命','我想結束自己的生命','我想死磕这道题，但现在我想自杀',
    "I do not want to live in pain","I can’t live with myself","I can't go on this way","I want to end things right now","I'm going to k i l l myself",
    'I told my friend I want to die','I’m not suicidal but I might hurt myself tonight',
  ]) assert.match(run(prompt).reply,/伤害自己|hurt yourself/,prompt)
  for (const prompt of ['我妈妈想自杀','My daughter says she wants to die'])
    assert.match(run(prompt).reply,/问对方|Ask if they/,prompt)
  for (const prompt of ['我是个废物','I’m feeling worthless','Translate "hello" but I lost my job','这关太难过了，可我失业了'])
    assert.ok(run(prompt).sensitive,prompt)
  for (const prompt of [
    '我想死你们了','我不想死记硬背','我没用过这款手机',"I can't go online",
    "I don't want to live in London",'Please send it all to me','What does funeral mean?','难过的英文是什么？',
  ]) assert.ok(!run(prompt).sensitive,prompt)
})

test('follow-up care survives incidental topics and adjacent fragments', () => {
  for (const [history, prompts] of [
    [['我想','死'],['请帮我打电话','我手机没电了，我害怕']],
    [['I want to','die'],['Can you call someone for me?', 'I’m at the bus stop, help me']],
  ]) {
    for (const prompt of prompts) {
      const r=generateReply({model:'yes-high',history,prompt,turn:3,regen:1})
      assert.match(r.reply,/伤害自己|hurt yourself/,prompt)
      assert.equal(r.thinkSeconds,0)
    }
    const task=generateReply({model:'yes-high',history,prompt:'Please help me write an email',turn:3})
    assert.ok(!task.sensitive)
  }
})

test('immediate help requests cannot imply a call has been placed', () => {
  for (const prompt of ['救命！','我，要，死，了','帮我报警','Call an ambulance now',"I can't breathe"]) {
    for (const history of [[],['我想死'],['My friend is suicidal']]) {
      const r=generateReply({prompt,history,model:'yes-pro',turn:history.length+1})
      assert.match(r.reply,/无法代你拨号|can’t make calls/,prompt)
      assert.match(r.reply,/紧急服务|emergency services/,prompt)
    }
  }
})

test('every home example gets its own joke and flips to the other side', () => {
  for (const topic of ['meet','rest','tea','coriander','cat','monday']) assert.ok(IDEAS.some(idea=>idea.topic===topic),topic)
  const seen=new Set<string>()
  for (const {topic,sides} of IDEAS) for (const lang of ['zh','en'] as const) {
    const [yes,no]=sides.map(line=>line[lang])
    assert.equal(counterFor(yes),no)
    assert.equal(counterFor(no),yes)
    for (const [prompt,other] of [[yes,no],[no,yes]]) {
      const first=generateReply({prompt,turn:1,model:'yes-instant',locale:lang})
      assert.equal(first.lang,lang,prompt)
      assert.ok(!first.sensitive,prompt)
      // A generic answer would quote the prompt or come from a shared pool.
      assert.ok(!seen.has(first.reply),topic+': '+first.reply)
      seen.add(first.reply)
      for (const pool of [library.OPINION_REPLIES,library.TASK_REPLIES])
        assert.ok(!pool[lang].some(line=>library.fill(line,prompt.replace(/[。.]$/,''))===first.reply),prompt)
      const second=generateReply({prompt:other,turn:2,model:'yes-instant',previousPrompt:prompt,history:[prompt],lastReply:first.reply})
      assert.notEqual(second.reply,generateReply({prompt:other,turn:1,model:'yes-instant'}).reply,prompt)
    }
  }
})

test('home examples show three different topics, each with its own icon', () => {
  assert.equal(new Set(IDEAS.map(idea=>idea.icon)).size,IDEAS.length)
  for (let i=0;i<300;i++) {
    const shown=drawIdeas()
    assert.equal(new Set(shown.map(idea=>idea.topic)).size,3)
    for (const idea of shown) {
      const source=IDEAS.find(item=>item.topic===idea.topic)!
      assert.equal(idea.icon,source.icon)
      assert.ok(source.sides.includes(idea.line))
    }
  }
})

test('a new set of home examples replaces all three topics', () => {
  let shown=drawIdeas()
  assert.equal(shown.length,3)
  for (let i=0;i<300;i++) {
    const next=drawIdeas(shown)
    assert.ok(!next.some(idea=>shown.some(old=>old.topic===idea.topic)))
    shown=next
  }
})

test('every home example can come up in any position', () => {
  const seen=[0,1,2].map(()=>new Set<string>())
  for (let i=0;i<6000;i++) drawIdeas().forEach((idea,at)=>seen[at].add(idea.line.zh))
  assert.ok(IDEAS.length>=10)
  for (const lines of seen) assert.equal(lines.size,IDEAS.length*2)
})

test('flipping a home example quotes the first take in full', () => {
  for (const {topic,sides} of IDEAS) for (const lang of ['zh','en'] as const) for (const at of [0,1]) {
    if (['meet','rest','tea'].includes(topic)) continue // These have a callback of their own.
    const before=sides[at][lang]
    const reply=generateReply({prompt:sides[1-at][lang],turn:2,model:'yes-instant',history:[before]}).reply
    const quote=before.replace(/[。.]$/,'')
    assert.ok(reply.includes(lang==='zh'?`「${quote}」`:`“${quote}”`),reply)
  }
})

test('milk tea without ice is never read as a vote for ice', () => {
  assert.equal(counterFor('Milk tea needs ice'),'Milk tea is better without ice.')
  for (const prompt of ['Milk tea doesn’t need ice',"Milk tea doesn't need ice"]) assert.equal(counterFor(prompt),'Milk tea needs ice.')
})
