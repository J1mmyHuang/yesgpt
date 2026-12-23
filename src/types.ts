export type Theme = 'light' | 'dark'
export type Lang = 'zh' | 'en'
export type ModelId = 'yes-instant' | 'yes-high' | 'yes-pro' | 'yesgpt-5.4' | 'yesgpt-o3' | 'yesgpt-mini'
export type Role = 'user' | 'assistant'
export type Intent = 'refuse' | 'impatient' | 'code' | 'facts' | 'default'
export type Archetype = 'masterplan' | 'stall' | 'throwback' | 'hype'

export interface ModelOption {
  id: ModelId
  name: string
  blurb: { zh: string; en: string }
}

export interface ChatMessage {
  id: string
  role: Role
  content: string
  thinking?: string
  thinkSeconds?: number
  createdAt: number
  model?: ModelId
  sensitive?: boolean
  replyTo?: string
  joke?: string
  stopped?: boolean
  regen?: number
}

export interface Chat {
  id: string
  temporary?: boolean
  title: string
  createdAt: number
  updatedAt: number
  model: ModelId
  messages: ChatMessage[]
}

export interface GenerateInput {
  prompt: string
  turn: number
  model: ModelId
  history?: string[]
  locale?: Lang
  recentJokes?: string[]
  previousPrompt?: string
  lastReply?: string
  seed?: number
  regen?: number
}

export interface GenerateResult {
  lang: Lang
  intent: Intent
  archetype: Archetype
  sensitive?: boolean
  joke?: string
  thinking: string
  reply: string
  thinkSeconds: number
}
