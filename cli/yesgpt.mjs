#!/usr/bin/env node
import { stdin, stdout, env } from 'node:process'
import pkg from '../package.json' with { type: 'json' }
import { clean } from './text.mjs'
import { answer, limit, modes, Session } from './session.mjs'
import { createDecoder } from './input.mjs'
import { render } from './screen.mjs'

function usage(zh) {
  return [
    'YesGPT ' + pkg.version + '  ·  ' + (zh ? '本地运行的聊天戏仿' : 'Local chatbot parody'),
    'yesgpt [options] [prompt]   ·   unlimited-tokens [options] [prompt]',
    '',
    zh ? '直接运行进入交互模式。给一句话或管道输入，直接输出回复。'
       : 'Start a chat without arguments. Pass a prompt or pipe text for one reply.',
    '--instant  --high  --pro  --fast',
    '--model instant|high|pro|5.4|o3|mini',
    '--lang en|zh  --no-mouse  --stats  --version  --help',
    '',
    zh ? 'Enter 发送    Ctrl+J 换行    / 命令    Tab 改口    Ctrl+D 退出'
       : 'Enter send    Ctrl+J newline    / commands    Tab flip    Ctrl+D exit',
  ].join('\n')
}

function options(args) {
  const lang = /^zh/i.test(env.LC_ALL || env.LC_MESSAGES || env.LANG) ? 'zh' : 'en'
  const opts = { lang, model: modes.instant, fast: false, mouse: true }
  while (args.length && args[0].startsWith('-')) {
    const key = args.shift()
    if (key === '--') break
    if (key === '--version' || key === '-v') opts.version = true
    else if (key === '--help' || key === '-h') opts.help = true
    else if (key === '--no-mouse') opts.mouse = false
    else if (key === '--fast') opts.fast = true
    else if (key === '--stats') opts.stats = true
    else if (key === '--lang' && ['zh','en'].includes(args[0])) opts.lang = args.shift()
    else if (key === '--model' && args.length && Object.hasOwn(modes, args[0])) opts.model = modes[args.shift()]
    else if (key.startsWith('--') && Object.hasOwn(modes, key.slice(2))) opts.model = modes[key.slice(2)]
    else throw new Error('Invalid option or value: ' + clean(key) + ' (see --help)')
  }
  return { ...opts, prompt: args.join(' ') }
}

function interact(settings) {
  const s = new Session(settings)
  let last, timer, closed = false
  const mouseOn = settings.mouse ? '\x1b[?1000h\x1b[?1006h' : ''
  const mouseOff = settings.mouse ? '\x1b[?1006l\x1b[?1000l' : ''

  function close() {
    if (closed) return
    closed = true
    clearTimeout(timer)
    decoder.close()
    stdin.off('data', decoder.write)
    stdout.off('resize', resize)
    stdin.setRawMode(false)
    stdin.pause()
    stdout.write('\x1b[0m' + mouseOff + '\x1b[?2004l\x1b[?25h\x1b[?1049l')
  }

  function draw() {
    if (closed) return
    if (s.done) return close()
    clearTimeout(timer)
    if (s.pending && Date.now() >= s.pending.until) s.finish()
    const frame = render(s, stdout.columns, stdout.rows, !Object.hasOwn(env, 'NO_COLOR'))
    let out = '\x1b[?25l'
    frame.output.forEach((line, j) => {
      if (line !== last?.output[j]) out += '\x1b[' + (j+1) + ';1H\x1b[2K' + line
    })
    if (frame.cursor) out += '\x1b[' + frame.cursor.y + ';' + frame.cursor.x + 'H\x1b[?25h'
    stdout.write(out)
    last = frame
    if (s.pending) timer = setTimeout(draw, Math.max(1, Math.min(250, s.pending.until - Date.now())))
  }
  function resize() { last = undefined; draw() }
  function scroll(delta) {
    if (s.choices.length) s.moveSelection(-Math.sign(delta))
    else if (s.help) s.helpOffset = Math.max(0, Math.min(s.helpOffset - delta, last.maxScroll || 0))
    else s.scroll = Math.max(0, Math.min(s.scroll + delta, last.maxScroll || 0))
  }

  const decoder = createDecoder(event => {
    if (event.type === 'mouse') {
      if (!settings.mouse) return
      if (event.action === 'click') {
        const hit = last.hits.find(h => h.y === event.y && event.x >= h.start && event.x < h.end)
        if (hit) hit.click(event.x - hit.start)
      } else scroll(event.action === 'up' ? 3 : -3)
    } else if (event.type === 'key') {
      if (event.key === 'pageUp' || event.key === 'pageDown') scroll((event.key === 'pageUp' ? 1 : -1) * Math.max(1,stdout.rows - 10))
      else s.key(event.key)
    } else s.edit(s.cursor, s.cursor, clean(event.text))
    draw()
  })
  process.once('exit', close)
  for (const [signal, code] of [['SIGHUP',129], ['SIGINT',130], ['SIGTERM',143]]) {
    process.once(signal, () => { process.exitCode = code; close() })
  }
  stdin.once('end', close)
  stdin.setEncoding('utf8')
  stdin.setRawMode(true)
  stdout.write('\x1b[?1049h\x1b[?2004h' + mouseOn)
  stdout.on('resize', resize)
  draw()
  stdin.on('data', decoder.write)
}

async function main() {
  const opts = options(process.argv.slice(2))
  if (opts.version) return console.log('YesGPT ' + pkg.version)
  if (opts.help) return console.log(usage(opts.lang === 'zh'))
  let input = opts.prompt
  if (!input && stdin.isTTY) {
    if (!stdout.isTTY || env.TERM === 'dumb') return console.log(usage(opts.lang === 'zh'))
    return interact(opts)
  }
  if (!input) {
    stdin.setEncoding('utf8')
    for await (const chunk of stdin) {
      input += chunk
      if (input.length > limit) break
    }
  }
  if (input.length > limit) throw new Error('Input exceeds ' + limit + ' UTF-16 units.')
  const prompt = clean(input).trim()
  if (!prompt) throw new Error('Please enter a prompt. See yesgpt --help.')
  console.log(answer(prompt, opts).reply)
  if (opts.stats) console.error('Tokens used: 0  ·  Tokens remaining: ∞')
}

main().catch(error => {
  console.error('yesgpt: ' + clean(error.message))
  process.exitCode = 1
})
