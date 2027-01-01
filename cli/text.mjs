const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' })
const ascii = /^[\x20-\x7e]*$/

// Consume terminal commands together with their parameters and string payloads.
// Support both ESC-prefixed and single-byte C1 introducers.
const controlString = /(?:\x1b[PX\]^_]|[\x90\x98\x9d-\x9f])[^\x07\x1b\x9c\r\n]*(?:\x07|\x1b\\|\x9c)?/g
const csi = /(?:\x1b\[|\x9b)[0-?]*[ -/]*[@-~]?/g
const escape = /\x1b[ -/]*[0-~]/g

export function clean(text) {
  return text
    .replace(controlString, '')
    .replace(csi, '')
    .replace(escape, '')
    .replace(/\r\n?/g, '\n')
    .replaceAll('\t', '  ')
    .replace(/[\x00-\x09\x0b-\x1f\x7f-\x9f\p{Bidi_Control}]/gu, '')
}

function* clusters(text) {
  if (ascii.test(text)) yield* text
  else for (const { segment } of segmenter.segment(text)) yield segment
}

export function graphemes(text) {
  return [...clusters(text)]
}

// East Asian wide/fullwidth blocks. Ambiguous symbols use one cell.
const wide = /[\u1100-\u115f\u2329\u232a\u2e80-\u303e\u3041-\u3247\u3250-\ua4c6\ua960-\ua97c\uac00-\ud7a3\uf900-\ufaff\ufe10-\ufe19\ufe30-\ufe6b\uff01-\uff60\uffe0-\uffe6\u{16fe0}-\u{18dff}\u{1aff0}-\u{1b2ff}\u{1f200}-\u{1f265}\u{20000}-\u{3fffd}]/u
const emoji = /\p{Emoji_Presentation}|\p{Emoji}\ufe0f|[#*0-9]\u20e3/u
const invisible = /^[\p{Mark}\p{Control}\p{Format}\p{Default_Ignorable_Code_Point}]+$/u

function cells(cluster) {
  if (ascii.test(cluster)) return 1
  if (invisible.test(cluster)) return 0
  return wide.test(cluster) || emoji.test(cluster) ? 2 : 1
}

function lineBreak(cluster) {
  return cluster === '\n' || cluster === '\r\n' || cluster === '\r'
}

export function width(text) {
  if (ascii.test(text)) return text.length
  let used = 0
  for (const cluster of clusters(text)) used += cells(cluster)
  return used
}

export function clip(text, maxCells) {
  if (maxCells <= 0) return ''
  if (ascii.test(text)) return text.slice(0, maxCells)
  let end = 0
  for (const cluster of clusters(text)) {
    maxCells -= cells(cluster)
    if (maxCells < 0 || lineBreak(cluster)) break
    end += cluster.length
  }
  return text.slice(0, end)
}

// Keep a double-width grapheme intact even in a one-cell viewport.
export function wrap(text, maxCells) {
  const rows = []
  let start = 0
  let end = 0
  let used = 0
  for (const cluster of clusters(text)) {
    const newline = lineBreak(cluster)
    const size = cells(cluster)
    if (newline || (used > 0 && used + size > maxCells)) {
      rows.push(text.slice(start, end))
      start = newline ? end + cluster.length : end
      used = 0
    }
    end += cluster.length
    used += size
  }
  rows.push(text.slice(start))
  return rows
}
