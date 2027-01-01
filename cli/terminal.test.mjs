import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { Session, modes, limit } from './session.mjs'
import { render, editorLines } from './screen.mjs'
import { clean } from './text.mjs'
import pkg from '../package.json' with { type: 'json' }

const chat = () => new Session({ model: modes.instant, lang: 'zh', fast: false })
const run = (args, input = '') => spawnSync(process.execPath, [fileURLToPath(new URL('yesgpt.mjs', import.meta.url)), ...args], {
  input, encoding: 'utf8', timeout: 8000,
})

test('both entry points share the same local engine, and pipes have clean stdout', () => {
  assert.equal(pkg.bin.yesgpt, pkg.bin['unlimited-tokens'])
  const direct = run(['--stats', '开会能提高效率。'])
  assert.equal(direct.status, 0)
  assert.match(direct.stdout, /十五分钟/)
  assert.match(direct.stderr, /Tokens remaining: ∞/)
  const piped = run([], '开会能提高效率。\n')
  assert.equal(piped.stdout, direct.stdout)
  assert.equal(piped.stderr, '')
  assert.equal(piped.stdout, clean(piped.stdout))
})

test('invalid input is rejected and option-like messages are literal after --', () => {
  for (const res of [run(['--model','bad']), run([], ''), run([], 'x'.repeat(limit + 1))]) {
    assert.equal(res.status, 1)
    assert.equal(res.stdout, '')
  }
  assert.equal(run(['--', '--pro']).status, 0)
})

test('Tab flips the last opinion and the engine sees both sides', () => {
  const s = chat()
  s.submit('开会能提高效率。')
  s.key('tab')
  assert.equal(s.draft, '开会浪费时间。')
  s.key('enter')
  assert.match(s.turns[1].reply, /反过来/)
  s.setDraft('草稿')
  s.key('up')
  assert.equal(s.draft, '开会浪费时间。')
  s.key('down')
  assert.equal(s.draft, '草稿')
  s.key('ctrl+n')
  assert.deepEqual(s.turns, [])
  assert.equal(s.saved, '')
})

test('slash commands, cancellation and skipping preserve the next draft', () => {
  const s = chat()
  s.setDraft('/pr')
  s.key('enter')
  assert.equal(s.model, modes.pro)
  s.submit('/fast 奶茶必须加冰。')
  assert.ok(s.pending.until <= Date.now() + 2000)
  s.setDraft('还有呢？')
  s.key('enter')
  assert.ok(s.notice)
  s.key('tab')
  assert.equal(s.notice, '')
  assert.equal(s.draft, '还有呢？')
  assert.ok(s.turns[0].reply)
  s.key('enter')
  s.key('escape')
  assert.ok(s.turns[1].cancelled)
  s.submit('/new')
  assert.equal(s.turns.length, 0)
})

test('the engine can skip the simulated delay and counterprompt for sensitive turns', () => {
  const s = chat()
  s.submit('/pro 我很难过')
  assert.equal(s.turns[0].sensitive, true)
  assert.equal(s.pending, null)
  assert.equal(s.suggestion, false)
})

test('editing keeps graphemes, explicit newlines and wrapped cursor positions intact', () => {
  const s = chat()
  s.setDraft('我👩🏽‍💻好')
  s.key('left')
  s.key('backspace')
  assert.equal(s.draft, '我好')
  s.key('newline')
  assert.equal(s.draft, '我\n好')
  const exact = editorLines('你呀', 2, 4)
  assert.deepEqual([exact.row, exact.col], [1, 0])
  const multi = editorLines('你好\nhi', 4, 4)
  assert.deepEqual([multi.row, multi.col], [1, 1])
})

test('mouse actions and keyboard actions target the same composer', () => {
  const s = chat()
  for (const [w,h] of [[80,24],[34,12],[120,35]]) {
    s.reset()
    s.setDraft('你好')
    const frame = render(s,w,h)
    assert.equal(frame.cursor.y, h-4)
    assert.doesNotMatch(clean(frame.output[h-5]), /─/)
    const send = frame.hits.find(hit => hit.y === h-4 && hit.end-hit.start === 6)
    send.click()
    assert.equal(s.turns[0].prompt,'你好')
    assert.ok(s.turns[0].reply)
  }
})

test('pending actions stay beside the countdown during scrollback', () => {
  const s = chat()
  s.submit('/high 早')
  const frame = render(s,80,24)
  const timer = frame.output.find(row => row.includes('跳过'))
  assert.match(timer, /停止/)
  assert.match(timer, /[0-9]s/)
  s.submit('/stop')
  assert.equal(s.pending, null)
})

test('a pending reply completing cannot redirect or invalidate the selected command', () => {
  for (const key of ['tab', 'enter']) {
    const s = chat()
    s.submit('/pro 奶茶必须加冰。')
    s.setDraft('/s')
    s.key('down')
    assert.equal(s.choices[s.selection][0], 'skip')
    s.finish()
    s.key(key)
    assert.equal(s.turns.length, 1)
    assert.ok(s.turns[0].reply)
    if (key === 'tab') assert.equal(s.draft, '/skip ')
    else assert.match(s.notice, /等待/)
  }
})
