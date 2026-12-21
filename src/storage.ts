import { repairParagraphs } from './engine/context'
import { MODELS } from './engine/library'
import type { Chat, ModelId, Theme } from './types'

const CHATS_KEY = 'yesgpt-chats'
const THEME_KEY = 'yesgpt-theme'
const MODEL_KEY = 'yesgpt-model'
const SIDEBAR_KEY = 'yesgpt-sidebar'

export function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function loadChats(): Chat[] {
  try {
    const raw = localStorage.getItem(CHATS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Chat[]
    if (!Array.isArray(parsed)) return []
    for (const chat of parsed as Chat[]) {
      for (const msg of chat.messages) {
        if (msg.role === 'assistant') msg.content = repairParagraphs(msg.content)
      }
    }
    return parsed
  } catch {
    return []
  }
}

export function saveChats(chats: Chat[]): void {
  localStorage.setItem(CHATS_KEY, JSON.stringify(chats))
}

export function loadTheme(): Theme {
  const stored = localStorage.getItem(THEME_KEY)
  if (stored === 'light' || stored === 'dark') return stored
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function saveTheme(theme: Theme): void {
  localStorage.setItem(THEME_KEY, theme)
  document.documentElement.setAttribute('data-theme', theme)
}

export function loadModel(): ModelId {
  const stored = localStorage.getItem(MODEL_KEY)
  return MODELS.find(item => item.id === stored)?.id ?? MODELS[0].id
}

export function saveModel(model: ModelId): void {
  localStorage.setItem(MODEL_KEY, model)
}

export function loadSidebarPreference(): boolean {
  const stored = localStorage.getItem(SIDEBAR_KEY)
  if (stored === '0') return false
  if (stored === '1') return true
  return true
}

export function loadSidebarOpen(): boolean {
  if (window.innerWidth <= 860) return false
  return loadSidebarPreference()
}

export function saveSidebarOpen(open: boolean): void {
  if (window.innerWidth <= 860) return
  localStorage.setItem(SIDEBAR_KEY, open ? '1' : '0')
}

export function titleFromPrompt(prompt: string): string {
  const clean = prompt.replace(/\s+/g, ' ').trim()
  return clean.length > 36 ? `${clean.slice(0, 36)}…` : clean || 'New chat'
}
