import assert from 'node:assert/strict'
import { test } from 'node:test'
import { clean, clip, graphemes, width, wrap } from './text.mjs'

test('cleans pasted text while retaining line breaks and indentation', () => {
  assert.equal(clean('a\r\n\t中文\r\n\nb\rc'), 'a\n  中文\n\nb\nc')
  assert.equal(clean('A\0\x07\x08\x7f\x85\u202eB\u2069'), 'AB')
  assert.equal(clean('👩🏽‍💻 e\u0301'), '👩🏽‍💻 e\u0301')
})

test('removes terminal commands, hyperlink wrappers and control strings', () => {
  assert.equal(clean('\x1b[31m你\x1b[0m\x9b2K好\x1b[?25l'), '你好')
  assert.equal(clean('\x1b]8;;https://example.org\x1b\\link\x1b]8;;\x07'), 'link')
  assert.equal(clean('a\x9d0;title\x9cb\x1bPpayload\x1b\\c\x1b(0'), 'abc')
  assert.equal(clean('a\x1b]unfinished\nb\x1b[31'), 'a\nb')
})

test('counts whole graphemes and their terminal cells', () => {
  const units = ['e\u0301', '👩🏽‍💻', '🇨🇳', '1️⃣', '❤️', '𠮷', 'A']
  assert.deepEqual(graphemes(units.join('')), units)
  assert.deepEqual(units.map(width), [1, 2, 2, 2, 2, 2, 1])
  assert.equal(width('你好，ＡＢ！東京한글'), 20)
  assert.equal(width('abc·—ｱ'), 6)
  assert.equal(width('\n\u0301\u200b\ufe0f'), 0)
  assert.equal(width(''), 0)
})

test('clips single-line text at grapheme boundaries', () => {
  assert.equal(clip('中文', 1), '')
  assert.equal(clip('中文', 3), '中')
  assert.equal(clip('e\u0301👨‍👩‍👧‍👦!', 3), 'e\u0301👨‍👩‍👧‍👦')
  assert.equal(clip('ab\ncd', 8), 'ab')
  assert.equal(clip('中\r\n文', 8), '中')
  assert.equal(clip('abc', 0), '')
  assert.equal(clip('abc', 2), 'ab')
})

test('wraps without splitting graphemes or losing spaces and empty lines', () => {
  assert.deepEqual(wrap('', 4), [''])
  assert.deepEqual(wrap('  ab\n\n中 a \n', 4), ['  ab', '', '中 a', ' ', ''])
  assert.deepEqual(wrap('a\r\nb\r', 4), ['a', 'b', ''])
  assert.deepEqual(wrap('a中👩🏽‍💻e\u0301', 3), ['a中', '👩🏽‍💻e\u0301'])
  assert.deepEqual(wrap('中文', 1), ['中', '文'])
})

test('long mixed-language pastes round-trip through wrapped rows', () => {
  const paste = '中文 👋🏽 abc '.repeat(4000)
  const rows = wrap(paste, 79)
  assert.equal(rows.join(''), paste)
  assert.ok(rows.every(row => width(row) <= 79))
})
