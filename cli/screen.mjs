import { clean, clip, width, wrap } from './text.mjs'
import { modes } from './session.mjs'

const colors = {
  ink: '1', soft: '2', green: '1;38;5;42', blue: '1;38;5;75',
  active: '1;38;5;16;48;5;78', amber: '38;5;173',
}

// Break prose at nearby word boundaries. Keep code and long tokens intact.
function replyLines(reply, cells) {
  const paragraphs = reply.replace(/\*\*([^*\n]+)\*\*/g, '$1').split('\n')
  return paragraphs.flatMap(paragraph => {
    const result = []
    while (paragraph) {
      const head = clip(paragraph, cells)
      if (head === paragraph) break
      const space = head.lastIndexOf(' ')
      const end = space > cells * 0.6 && /[a-z]/i.test(head.at(-1)) ? space : head.length
      result.push(paragraph.slice(0, end))
      paragraph = paragraph.slice(end).trimStart()
    }
    return [...result, paragraph]
  })
}

// Offsets are UTF-16 indices for editing. Coordinates on screen are terminal cells.
export function editorLines(text, cursor, cells) {
  const lines = []
  let offset = 0
  for (const value of wrap(text, cells)) {
    lines.push({ value, start: offset })
    offset += value.length
    if (text[offset] === '\n') offset++
  }
  if (width(lines.at(-1).value) === cells) lines.push({ value: '', start: text.length })
  const row = lines.findLastIndex(line => line.start <= cursor)
  return { lines, row, col: width(text.slice(lines[row].start, cursor)) }
}

export function render(s, columns, rows, color = true) {
  const i = (zh, en) => s.i(zh, en)
  const w = Math.max(1, Math.min(columns - 3, 104))
  const left = Math.max(1, Math.floor((columns - w) / 2) + 1)
  const output = Array(rows).fill('')
  const hits = []
  function put(y, x, text, style = '', click, size = w - x) {
    if (y < 1 || y > rows || x < 0 || x >= w) return
    const label = clip(text, Math.min(size, w - x))
    const pen = color ? colors[style] : style === 'active' ? '7' : ''
    output[y-1] += '\x1b[' + y + ';' + (x + left) + 'H' +
      (pen ? '\x1b[' + pen + 'm' + label + '\x1b[0m' : label)
    if (click) hits.push({ y, start: left + x, end: left + x + width(label), click })
  }
  if (columns < 32 || rows < 10) {
    put(1, 0, i('请放大窗口 · Ctrl+D 退出','Enlarge window · Ctrl+D exits'))
    return { output, hits }
  }
  const head = w >= 52 ? '✳ YesGPT   ' + i('本地戏仿','Local parody') : '✳ YesGPT'
  put(1, 0, head, 'green')
  let right = w
  function link(text, action) {
    right -= width(text)
    if (right > width(head)) put(1, right, text, 'ink', action)
    right -= 2
  }
  link('×', () => { s.done = true })
  link(i('EN', '中文'), () => { s.lang = i('en','zh') })
  link(s.help ? i('返回','Back') : '/help', () => { s.help = !s.help; s.helpOffset = 0 })
  link(i('+ 新对话', '+ New'), () => s.reset())

  // Composer is anchored to the bottom. It can grow to four rows.
  const cells = w - 10
  const { lines, row, col } = editorLines(s.draft, s.cursor, cells)
  const count = Math.min(lines.length, 4, rows - 9)
  const first = Math.max(0, row - count + 1)
  const top = rows - count - 4
  const send = i(' 发送 ', ' Send ')
  put(top, 0, '─'.repeat(w), 'green')
  put(rows - 3, 0, '─'.repeat(w), 'green')
  for (let j = 0; j < count; j++) {
    const line = lines[first+j]
    const y = top + 1 + j
    if (first+j === row) put(y, 0, '❯', 'green')
    const ghost = !s.draft && (s.suggestion || i('说点什么，或输入 /','Say something, or type /'))
    put(y, 2, ghost || line.value, ghost ? 'soft' : '', null, cells)
    hits.push({ y, start: left + 2, end: left + w - width(send), click: x => {
      if (!s.draft && s.suggestion) { s.setDraft(s.suggestion); return }
      s.cursor = line.start + clip(line.value, x).length
    } })
  }
  put(rows-4, w-width(send), send, s.draft ? 'active' : 'soft', () => s.key('enter'))
  const cursor = { y: top + 1 + row - first, x: left + 2 + col }

  const mode = Object.keys(modes).find(k => modes[k] === s.model)
  const tabs = w >= 64 ? Object.keys(modes) : ['instant','high','pro']
  if (!tabs.includes(mode)) tabs[0] = mode
  let at = 0
  for (const key of tabs) {
    const text = ' ' + (key === 'o3' ? key : key[0].toUpperCase()+key.slice(1)) + ' '
    put(rows-2, at, text, key === mode ? 'active' : 'ink', () => { s.model = modes[key] })
    at += width(text)
  }
  put(rows-2, at, ' Fast ', s.fast ? 'active' : 'soft', () => { s.fast = !s.fast })
  const balance = w >= 64 ? '0 used  /  ∞ tokens' : '∞'
  if (w - width(balance) >= at + 6) put(rows-2, w - width(balance), balance, 'green')
  const hint = s.choices.length ? i('↑↓ 选择   Tab 补全   Enter 确认   Esc 关闭','↑↓ select   Tab complete   Enter choose   Esc close')
    : s.pending ? i('Tab 跳过等待   Esc 停止','Tab skip wait   Esc stop')
    : s.suggestion && !s.draft ? i('Tab 换个立场   Enter 发送','Tab take the other side   Enter send')
    : i('Enter 发送   Ctrl+J 换行   / 命令   Ctrl+D 退出','Enter send   Ctrl+J newline   / commands   Ctrl+D exit')
  put(rows-1, 0, s.notice || hint, s.notice ? 'amber' : 'soft')

  let end = top - 1
  const choices = s.choices
  if (choices.length) {
    const len = Math.min(choices.length, 6, end - 1)
    const start = Math.max(0, s.selection - len + 1)
    choices.slice(start, start + len).forEach(([key, zh, en], n) => {
      const prefix = n + start === s.selection ? '› ' : '  '
      const label = prefix + ('/' + key).padEnd(12) + i(zh, en)
      put(end - len + n + 1, 0, label, n + start === s.selection ? 'active' : '', () => s.submit('/' + key))
    })
    end -= len
  }

  const content = []
  const line = (value, style, click) => content.push({ value, style, click })
  if (s.help) {
    line(i('快捷键  ·  Esc 返回', 'Shortcuts  ·  Esc to return'), 'green')
    line(i('↑ ↓        历史消息或选择示例', '↑ ↓        History or examples'))
    line(i('Tab        补全命令、改口、跳过等待', 'Tab        Complete, switch sides or skip wait'))
    line(i('Ctrl+J     换行', 'Ctrl+J     New line'))
    line(i('PgUp/Dn    翻页，也可用滚轮', 'PgUp/Dn    Scroll, or use the wheel'))
    line(i('Ctrl+N     新对话', 'Ctrl+N     New chat'))
    line(i('Ctrl+D     退出，清空本次记录', 'Ctrl+D     Exit and forget this session'))
    line(i('/tokens    本地段子，额度无限', '/tokens    Local jokes, infinite balance'), 'green')
  } else if (!s.turns.length) {
    if (end >= 9) {
      line(i('你说得对。','You’re right.'), 'green')
      line(i('刚才说反了？那你现在说得更对。','Changed your mind? Even better.'), 'ink')
      line('')
    }
    if (end >= 6) line(i('挑一句试试   ↑ ↓','Pick a side   ↑ ↓'), 'soft')
    for (const idea of s.ideas) {
      const text = idea.line[s.lang]
      line('  › ' + text, s.draft === text ? 'green' : '', () => s.setDraft(text))
    }
  } else {
    for (const t of s.turns) {
      wrap(t.prompt, w-2).forEach((value, j) => line((j ? '  ' : '› ') + value, 'blue'))
      if (t.cancelled) line(i('  已停止','  Stopped'), 'soft')
      if (t.reply) {
        replyLines(t.reply, w-2).forEach((value, j) => line((j ? '  ' : '✳ ') + value, j ? '' : 'ink'))
      }
      line('')
    }
    if (s.pending && end > 2) {
      const n = Math.max(0,Math.ceil((s.pending.until - Date.now())/1000))
      const skip = i('跳过','Skip')
      const stop = i('停止','Stop')
      const status = '✳ ' + n + 's  ' + clean(s.pending.thinking).split('\n')[0]
      put(end, 0, width(status) <= w-12 ? status : clip(status, w-13) + '…', 'amber')
      put(end, w-11, skip, 'green', () => s.finish())
      put(end, w-5, stop, 'amber', () => s.finish(true))
      end--
    }
  }
  const windowSize = Math.max(0, end - 2)
  const maxScroll = Math.max(0, content.length - windowSize)
  const from = s.help ? Math.min(maxScroll, s.helpOffset) : !s.turns.length ? 0 : Math.max(0, maxScroll - s.scroll)
  const pad = s.turns.length || s.help ? 0 : Math.max(0,Math.floor((windowSize-content.length)/2))
  content.slice(from,from + windowSize).forEach(({value,style,click},n) => put(3 + n + pad, 0, value, style, click))
  if (s.help && maxScroll && !choices.length) put(2, 0, 'PgUp / PgDn', 'soft')
  if (s.scroll && !s.help && !choices.length) put(2, w - 14, i('↓ 回到底部', '↓ Latest'), 'green', () => { s.scroll = 0 })
  return { output, hits, cursor, maxScroll }
}
