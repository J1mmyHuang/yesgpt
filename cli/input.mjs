import { clean } from './text.mjs'

const escape = '\x1b'
const pasteEnd = '\x1b[201~'
const controls = {
  '\r': 'enter', '\n': 'newline', '\t': 'tab', '\x7f': 'backspace', '\b': 'backspace', '\x1f': 'ctrl+/',
}
for (let n = 1; n <= 26; n++) controls[String.fromCharCode(n)] ??= 'ctrl+' + String.fromCharCode(n + 96)

const keys = {
  A: 'up', B: 'down', C: 'right', D: 'left', H: 'home', F: 'end', Z: 'shiftTab',
  '1~': 'home', '7~': 'home', '4~': 'end', '8~': 'end', '3~': 'delete',
  '5~': 'pageUp', '6~': 'pageDown', '13;2u': 'newline', '27;2;13~': 'newline',
}

function readSequence(sequence) {
  const mouse = /^<(\d+);([1-9]\d*);([1-9]\d*)M$/.exec(sequence)
  if (mouse) {
    const [, button, x, y] = mouse.map(Number)
    if (![button, x, y].every(Number.isSafeInteger) || button > 127) return
    // Ignore modifier bits but keep motion, wheel and button bits distinct.
    const action = { 0: 'click', 64: 'up', 65: 'down' }[button & ~28]
    if (action) return { type: 'mouse', action, x, y }
  }
  const key = keys[sequence.replace(/^1;\d+(?=[A-DFH]$)/, '')]
  if (key) return { type: 'key', key }
}

// Feed UTF-8 decoded strings from stdin. A read may end anywhere in a packet.
export function createDecoder(emit) {
  let state = 'text'
  let sequence = ''
  let paste = ''
  let matched = 0
  let timer

  function write(chunk) {
    clearTimeout(timer)
    let text = ''
    function flush() {
      if (text && state !== 'closed') emit({ type: 'text', text })
      text = ''
    }

    for (const char of chunk) {
      if (state === 'closed') return
      if (state === 'paste') {
        // Only the end marker has meaning inside bracketed paste.
        paste += char
        if (char === pasteEnd[matched]) matched++
        else matched = char === escape ? 1 : 0
        if (matched === pasteEnd.length) {
          const body = clean(paste.slice(0, -matched))
          paste = ''
          matched = 0
          state = 'text'
          emit({ type: 'paste', text: body })
        }
        continue
      }
      if (state === 'string' || state === 'stringEscape') {
        if (char === '\x07' || char === '\x9c' || (state === 'stringEscape' && char === '\\')) state = 'text'
        else state = char === escape ? 'stringEscape' : 'string'
        continue
      }
      if (state === 'text' && !/[\x00-\x1f\x7f-\x9f]/.test(char)) {
        text += char
        continue
      }
      flush()
      if (state === 'closed') return
      const escaped = state === 'escape'
      if (char === escape) {
        state = 'escape'
        if (escaped) emit({ type: 'key', key: 'escape' })
      } else if (controls[char]) {
        state = 'text'
        const key = escaped && char === '\r' ? 'newline' : controls[char]
        emit({ type: 'key', key })
      } else if (state === 'sequence') {
        if (sequence.length <= 64) sequence += char
        if (/[@-~]/.test(char)) {
          state = sequence === '200~' ? 'paste' : 'text'
          const event = readSequence(sequence)
          if (event) emit(event)
        }
      } else if (char === '\x9b' || (escaped && '[O'.includes(char))) {
        state = 'sequence'
        sequence = ''
      } else if (/[\x90\x98\x9d-\x9f]/.test(char) || (escaped && ']PX^_'.includes(char))) {
        state = 'string'
      } else {
        // Intermediate bytes precede a final byte in charset selectors, e.g. ESC ( B.
        state = /[ -/]/.test(char) ? 'intermediate' : 'text'
      }
    }
    flush()
    if (state === 'escape') {
      timer = setTimeout(() => {
        state = 'text'
        emit({ type: 'key', key: 'escape' })
      }, 35)
    }
  }

  function close() {
    clearTimeout(timer)
    state = 'closed'
    paste = ''
  }
  return { write, close }
}
