import assert from 'node:assert/strict'
import { test } from 'node:test'
import { detectIntent, detectLang } from './detect.ts'
import { STARTERS, oppositePrompt } from './library.ts'
import { repairParagraphs } from './context.ts'
import { generateReply } from './generate.ts'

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
    const replies = (['yes-instant', 'yes-thinking', 'yes-pro'] as const).map(model =>
      generateReply({ prompt, model, seed: 2, turn: 1 }))
    assert.deepEqual(replies.map(r => r.thinkSeconds), [0, 4, 6])
    assert.equal(new Set(replies.map(r => r.reply)).size, 3)
  }
})
