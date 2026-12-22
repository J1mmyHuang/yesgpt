import type { Intent, Lang } from '../types'

const CJK = /[\u3400-\u9FFF\uF900-\uFAFF]/

export function detectLang(text: string): Lang {
  return CJK.test(text) ? 'zh' : 'en'
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function hasAny(text: string, needles: string[]): boolean {
  const lower = text.toLowerCase()
  return needles.some((needle) => {
    const n = needle.toLowerCase()
    if (/[\u3400-\u9FFF]/.test(n) || /[^a-z0-9\s]/i.test(n)) return lower.includes(n)
    return new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(n)}(?:$|[^a-z0-9])`, 'i').test(lower)
  })
}

const REFUSE = [
  '拒绝',
  '说不可以',
  '请不同意我',
  '不要答应',
  'refuse',
  'say no',
  'claudnt',
  "claudn't",
  'claudn’t',
  'deny this',
  'deny me',
]

const IMPATIENT = [
  '直接给',
  '别废话',
  '给答案',
  '具体步骤',
  '快点说',
  '不要绕',
  '别绕',
  'just tell me',
  'stop stalling',
  'give me the answer',
  'no fluff',
  'be direct',
  'cut the fluff',
  'answer me',
  'skip the pep talk',
]

const CODE = [
  '代码',
  '脚本',
  '编程',
  '函数',
  '报错',
  'python',
  'javascript',
  'typescript',
  'function',
  'bug',
  'code',
  'script',
  'implement',
  'debug',
  'react',
  'sql',
  'html',
  'css',
  'java',
  'rust',
  'golang',
]

const FACTS = [
  '1+1',
  '1 + 1',
  '2+2',
  '2 + 2',
  '证明',
  '黎曼',
  '是什么',
  '等于几',
  '多少',
  'riemann',
  'what is',
  "what's",
  'prove',
  'proof',
  'how many',
  'solve',
  'calculate',
  'math',
]

export function detectIntent(text: string): Intent {
  if (hasAny(text, REFUSE)) return 'refuse'
  if (hasAny(text, IMPATIENT)) return 'impatient'
  if (hasAny(text, CODE)) return 'code'
  if (hasAny(text, FACTS)) return 'facts'
  return 'default'
}

export function hashString(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

// Scramble the seed per salt. A plain modulo ties every pool to the same
// remainder, so most opener and body pairings would never come up.
export function pick<T>(items: T[], seed: number, salt: number): T {
  let h = Math.imul(seed ^ Math.imul(salt + 1, 0x9e3779b1), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return items[((h ^ (h >>> 16)) >>> 0) % items.length]
}
