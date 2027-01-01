import { commands, parseCommand } from '../src/commands.ts'
import { generateReply } from '../src/engine/generate.ts'
import { counterFor, repairParagraphs } from '../src/engine/context.ts'
import { drawIdeas } from '../src/engine/ideas.ts'
import { clean, graphemes } from './text.mjs'

export const modes = {
  instant: 'yes-instant', high: 'yes-high', pro: 'yes-pro',
  '5.4': 'yesgpt-5.4', o3: 'yesgpt-o3', mini: 'yesgpt-mini',
}
const extra = [
  ['help', '快捷键和玩法', 'Show shortcuts'],
  ['lang', '切换中英文', 'Switch language'],
  ['tokens', '查余额', 'Check balance'],
  ['exit', '退出', 'Exit'],
]
export const limit = 8192
export function answer(prompt, settings, turns = []) {
  const history = turns.map(t => t.prompt)
  const result = generateReply({
    prompt, turn: turns.length + 1, model: settings.model, history,
    previousPrompt: history.at(-1), lastReply: turns.at(-1)?.reply,
    recentJokes: turns.map(t => t.joke).filter(Boolean).slice(-4), locale: settings.lang,
  })
  return { ...result, reply: clean(repairParagraphs(result.reply)) }
}

// All state, including input history, belongs to this terminal session.
export class Session {
  constructor(settings) {
    this.lang = settings.lang
    this.model = settings.model
    this.fast = settings.fast
    this.done = false
    this.ideas = []
    this.reset()
  }

  i(zh, en) { return this.lang === 'zh' ? zh : en }

  reset() {
    this.turns = []
    this.saved = ''
    this.helpOffset = 0
    this.pending = null
    this.scroll = 0
    this.ideas = drawIdeas(this.ideas)
    this.help = false
    this.setDraft('')
  }

  setDraft(text, historyIndex = this.turns.length) {
    this.draft = text
    this.cursor = text.length
    this.historyIndex = historyIndex
    this.selection = 0
    this.notice = ''
  }

  edit(start, end, text) {
    const next = this.draft.slice(0, start) + text + this.draft.slice(end)
    if (next.length > limit) {
      this.notice = this.i('输入太长，请分段发送。', 'Input too long. Send it in parts.')
      return
    }
    this.setDraft(next)
    this.cursor = start + text.length
    this.help = false
  }

  get choices() {
    if (!/^\/[a-z0-9.]*$/i.test(this.draft)) return []
    const prefix = this.draft.slice(1).toLowerCase()
    // Keep the order stable if a pending reply finishes while the menu is open.
    return [...commands, ...extra].filter(([key]) => key.startsWith(prefix))
  }

  get suggestion() {
    const last = this.turns.at(-1)
    return last && !this.pending && !last.sensitive && counterFor(last.prompt)
  }

  moveSelection(delta) {
    const n = this.choices.length
    if (n) this.selection = (this.selection + n + delta) % n
  }

  finish(cancel = false) {
    if (!this.pending) return
    this.notice = ''
    const last = this.turns.at(-1)
    if (cancel) last.cancelled = true
    else Object.assign(last, { reply: this.pending.reply, joke: this.pending.joke })
    this.pending = null
    this.scroll = 0
  }

  submit(text = this.draft) {
    const line = text.trim()
    if (!line) return
    const command = line.toLowerCase()
    if (['/exit','/quit'].includes(command)) { this.done = true; return }
    if (command === '/help') { this.help = !this.help; this.helpOffset = 0; this.setDraft(''); return }
    if (command === '/lang') { this.lang = this.i('en','zh'); this.setDraft(''); return }
    if (command === '/tokens') {
      this.setDraft('')
      this.notice = this.i('已用 0 · 剩余 ∞ · 全部在本地运行', 'Used 0 · Remaining ∞ · Runs locally')
      return
    }
    const parsed = parseCommand(line)
    if (parsed?.action) {
      if (['temp','new'].includes(parsed.action)) {
        this.reset()
        if (parsed.privateText) this.setDraft(parsed.privateText)
      } else {
        this.setDraft('')
        if (this.pending) this.finish(parsed.action === 'stop')
        else this.notice = this.i('当前没有等待中的回复。', 'There is no pending reply.')
      }
      return
    }
    if (parsed?.model) this.model = parsed.model
    if (parsed?.fast !== undefined) this.fast = parsed.fast
    const prompt = parsed?.prompt ?? line
    if (prompt && this.pending) {
      this.notice = this.i('按 Tab 跳过等待，Esc 停止回复。', 'Tab to skip the wait, Esc to stop.')
      return
    }
    this.help = false
    if (prompt) {
      const result = answer(prompt, this, this.turns)
      this.turns.push({ prompt, sensitive: result.sensitive })
      const seconds = this.fast ? Math.min(result.thinkSeconds, this.model === 'yes-pro' ? 2 : 1) : result.thinkSeconds
      this.pending = { ...result, until: Date.now() + seconds * 1000 }
      if (!seconds) this.finish()
      this.scroll = 0
    }
    this.setDraft('')
  }

  key(key) {
    const choices = this.choices
    const before = this.draft.slice(0, this.cursor)
    const after = this.draft.slice(this.cursor)
    switch (key) {
      case 'ctrl+d': this.done = true; break
      case 'ctrl+c':
      case 'escape':
        if (this.help) this.help = false
        else if (this.pending) this.finish(true)
        else if (this.draft) this.setDraft('')
        else if (key === 'ctrl+c') this.done = true
        else this.scroll = 0
        break
      case 'ctrl+n': case 'ctrl+l': this.reset(); break
      case 'ctrl+a': case 'home': this.cursor = 0; break
      case 'ctrl+e': case 'end': this.cursor = this.draft.length; break
      case 'ctrl+u': this.edit(0, this.cursor, ''); break
      case 'ctrl+w': this.edit(before.replace(/\S+\s*$/, '').length, this.cursor, ''); break
      case 'left': this.cursor -= graphemes(before).at(-1)?.length ?? 0; break
      case 'right': this.cursor += graphemes(after)[0]?.length ?? 0; break
      case 'backspace':
        if (before) this.edit(this.cursor - graphemes(before).at(-1).length, this.cursor, '')
        break
      case 'delete':
        if (after) this.edit(this.cursor, this.cursor + graphemes(after)[0].length, '')
        break
      case 'newline': this.edit(this.cursor, this.cursor, '\n'); break
      case 'enter': this.submit(choices.length ? '/' + choices[this.selection][0] : this.draft); break
      case 'tab':
        if (choices.length) this.setDraft('/' + choices[this.selection][0] + ' ')
        else if (this.pending) this.finish()
        else if (!this.draft && this.suggestion) this.setDraft(this.suggestion)
        else if (!this.turns.length) this.cycleIdea(1)
        break
      case 'shiftTab': if (choices.length) this.moveSelection(-1); else if (!this.turns.length) this.cycleIdea(-1); break
      case 'up': case 'down': {
        const delta = key === 'up' ? -1 : 1
        if (choices.length) this.moveSelection(delta)
        else if (this.turns.length) {
          if (this.historyIndex === this.turns.length) this.saved = this.draft
          const next = Math.max(0, Math.min(this.turns.length, this.historyIndex + delta))
          this.setDraft(this.turns[next]?.prompt ?? this.saved, next)
        } else this.cycleIdea(delta)
        break
      }
    }
  }

  cycleIdea(delta) {
    const examples = this.ideas.map(i => i.line[this.lang])
    const index = examples.indexOf(this.draft)
    if (this.draft && index < 0) return
    this.setDraft(examples[(index < 0 ? (delta > 0 ? 0 : examples.length - 1) : index + delta + examples.length) % examples.length])
  }
}
