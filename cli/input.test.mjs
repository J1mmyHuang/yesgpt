import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createDecoder } from './input.mjs'

function decode(...chunks) {
  const events = []
  const decoder = createDecoder(event => events.push(event))
  for (const chunk of chunks) decoder.write(chunk)
  decoder.close()
  return events
}

const key = key => ({ type: 'key', key })
const text = text => ({ type: 'text', text })

test('groups printable text between keystrokes and preserves Chinese and emoji', () => {
  assert.deepEqual(decode('Hello 你好🌻\r\t\x7f\x08\n\x1b\r\x1b[13;2u\x1b[27;2;13~'), [
    text('Hello 你好🌻'), key('enter'), key('tab'), key('backspace'), key('backspace'),
    key('newline'), key('newline'), key('newline'), key('newline'),
  ])
})

test('recognizes control shortcuts, cursor keys and application keypad sequences', () => {
  assert.deepEqual(decode('\x01\x03\x04\x05\x0c\x0e\x15\x17'), [
    'ctrl+a', 'ctrl+c', 'ctrl+d', 'ctrl+e', 'ctrl+l', 'ctrl+n', 'ctrl+u', 'ctrl+w',
  ].map(key))
  assert.deepEqual(decode(...'\x1b[A\x1bOB\x1b[1;5D\x1b[C\x1b[Z\x1bOH\x1b[F\x1b[3~\x1b[5~\x1b[6~'), [
    'up', 'down', 'left', 'right', 'shiftTab', 'home', 'end', 'delete', 'pageUp', 'pageDown',
  ].map(key))
})

test('handles fragmented SGR clicks and wheel packets in one-based cell coordinates', () => {
  const packets = '\x1b[<0;27;1M\x1b[<0;27;1m\x1b[<32;9;9M\x1b[<2;3;4M\x1b[<64;1;2M\x1b[<65;2;1M'
  assert.deepEqual(decode(...packets), [
    { type: 'mouse', action: 'click', x: 27, y: 1 },
    { type: 'mouse', action: 'up', x: 1, y: 2 },
    { type: 'mouse', action: 'down', x: 2, y: 1 },
  ])
})

test('bracketed paste is one insertion, even with split delimiters and embedded controls', () => {
  const input = 'a\x1b[200~/quit\r\n中文\r\t🌷\x03\x1b[A\x1b[201~z\r'
  const expected = [text('a'), { type: 'paste', text: '/quit\n中文\n  🌷' }, text('z'), key('enter')]
  for (let i = 0; i <= input.length; i++) {
    assert.deepEqual(decode(input.slice(0, i), input.slice(i)), expected)
  }
  assert.deepEqual(decode(...input), expected)
  assert.deepEqual(decode('\x1b[200~/quit\r'), [])
})

test('discards split terminal reports, focus notifications and control strings', () => {
  assert.deepEqual(decode(...'\x1b[?1;2c\x1b[4;8R\x1b[I\x1b[O\x1b]0;title\x07\x1bPbody\x1b\\\x1b(B好'), [text('好')])
})

test('a shortcut interrupts a partial sequence and close stops the current chunk', () => {
  assert.deepEqual(decode('\x1b[<0;2', '\x03hi'), [key('ctrl+c'), text('hi')])
  const events = []
  const decoder = createDecoder(event => {
    events.push(event)
    decoder.close()
  })
  decoder.write('\x1b\x1bhi\r')
  assert.deepEqual(events, [key('escape')])
})

test('delays standalone Escape and cancels pending input on close', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const events = []
  const decoder = createDecoder(event => events.push(event))
  decoder.write('\x1b')
  assert.deepEqual(events, [])
  t.mock.timers.tick(100)
  assert.deepEqual(events, [key('escape')])
  decoder.write('\x1b')
  decoder.close()
  decoder.write('ignored')
  t.mock.timers.tick(100)
  assert.deepEqual(events, [key('escape')])
})
