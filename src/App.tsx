import { useLayoutEffect, useEffect, useMemo, useRef, useState } from 'react'
import { generateReply, thumbsDownMessage } from './engine/generate'
import { detectLang } from './engine/detect'
import { MODELS, STARTERS, oppositePrompt } from './engine/library'
import { Markdown } from './markdown'
import {
  loadChats,
  loadModel,
  loadSidebarOpen,
  loadSidebarPreference,
  loadTheme,
  saveChats,
  saveModel,
  saveSidebarOpen,
  saveTheme,
  titleFromPrompt,
  uid,
} from './storage'
import type { Chat, ChatMessage, Lang, ModelId, Theme } from './types'

type Phase = 'idle' | 'thinking' | 'streaming'

function emptyChat(model: ModelId): Chat {
  const now = Date.now()
  return {
    id: uid(),
    title: 'New chat',
    createdAt: now,
    updatedAt: now,
    model,
    messages: [],
  }
}

function uiLang(): Lang {
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en'
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => loadTheme())
  const [model, setModel] = useState<ModelId>(() => loadModel())
  const [sidebarOpen, setSidebarOpen] = useState(() => loadSidebarOpen())
  const [chats, setChats] = useState<Chat[]>(() => {
    const stored = loadChats()
    return stored.length ? stored : [emptyChat(loadModel())]
  })
  const [activeId, setActiveId] = useState(() => {
    const stored = loadChats()
    const pool = stored.length ? stored : chats
    return [...pool].sort((a, b) => b.updatedAt - a.updatedAt)[0]?.id ?? ''
  })
  const [query, setQuery] = useState('')
  const [ideas, setIdeas] = useState(false)
  const [draft, setDraft] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [liveThinking, setLiveThinking] = useState('')
  const [liveReply, setLiveReply] = useState('')
  const [thinkOpen, setThinkOpen] = useState(true)
  const [toast, setToast] = useState('')
  const [modelOpen, setModelOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [promptLang, setPromptLang] = useState<Lang>(uiLang())
  const abortRef = useRef(false)
  const runIdRef = useRef(0)
  const runChatIdRef = useRef<string | null>(null)
  const regenRef = useRef(0)
  const liveThinkingRef = useRef('')
  const liveReplyRef = useRef('')
  const scrollerRef = useRef<HTMLDivElement>(null)
  const composerY = useRef<number | null>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const lang = uiLang()
  const [liveThinkSeconds, setLiveThinkSeconds] = useState(3)
  const pendingRef = useRef<{
    chatId: string
    lang: Lang
    thinking: string
    thinkSeconds: number
    previous?: ChatMessage
  } | null>(null)

  const active = chats.find((c) => c.id === activeId) ?? chats[0]
  const busy = phase !== 'idle'
  const home = !active?.messages.length && !busy
  const zh = lang === 'zh'
  const latest = active?.messages.at(-1)
  const counter = !busy && !draft && latest?.role === 'assistant' && !latest.stopped
    ? oppositePrompt(active.messages.at(-2)?.content ?? '')
    : undefined

  useEffect(() => {
    saveTheme(theme)
  }, [theme])

  useEffect(() => {
    saveModel(model)
  }, [model])

  useEffect(() => {
    saveSidebarOpen(sidebarOpen)
  }, [sidebarOpen])

  useEffect(() => {
    let narrow = window.innerWidth <= 860
    const onResize = () => {
      const nextNarrow = window.innerWidth <= 860
      if (nextNarrow === narrow) return
      narrow = nextNarrow
      setSidebarOpen(nextNarrow ? false : loadSidebarPreference())
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    saveChats(chats)
  }, [chats])

  useEffect(() => {
    const list = scrollerRef.current
    if (list && (phase !== 'idle' || active?.messages.length)) list.scrollTop = list.scrollHeight
  }, [active?.messages, liveReply, liveThinking, phase])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(''), 4200)
    return () => window.clearTimeout(t)
  }, [toast])

  useLayoutEffect(() => {
    const field = inputRef.current
    if (!field) return
    const form = field.form
    if (form && composerY.current !== null) {
      const delta = composerY.current - form.getBoundingClientRect().top
      composerY.current = null
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        form.animate([{ transform: 'translateY(' + delta + 'px)' }, { transform: 'translateY(0)' }],
          { duration: 340, easing: 'cubic-bezier(.2,.8,.2,1)' })
      }
    }
    field.style.height = 'auto'
    field.style.height = Math.min(field.scrollHeight, 160) + 'px'
  }, [draft, home])

  useEffect(() => {
    const dismiss = (event: PointerEvent) => {
      const node = event.target as Element
      if (!node.closest('.model-wrap')) setModelOpen(false)
      if (!node.closest('.tools')) setIdeas(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setModelOpen(false)
        setAboutOpen(false)
        setIdeas(false)
        if (window.innerWidth <= 860) setSidebarOpen(false)
      }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [])

  const currentModel = useMemo(() => MODELS.find((m) => m.id === model) ?? MODELS[0], [model])

  function updateChat(id: string, updater: (chat: Chat) => Chat) {
    setChats((prev) => prev.map((chat) => (chat.id === id ? updater(chat) : chat)))
  }

  function cancelGeneration() {
    const pending = pendingRef.current
    runIdRef.current += 1
    abortRef.current = true
    runChatIdRef.current = null
    pendingRef.current = null
    setPhase('idle')
    setLiveReply('')
    setLiveThinking('')
    if (!pending) return
    updateChat(pending.chatId, (chat) => {
      const last = chat.messages[chat.messages.length - 1]
      if (!last || last.role !== 'user') return chat
      const restored =
        pending.previous ??
        ({
          id: uid(),
          role: 'assistant',
          content:
            pending.lang === 'zh' ? '（生成已停止。承诺仍有效。）' : '(Generation stopped. The promise still stands.)',
          thinking: pending.thinking || liveThinkingRef.current,
          thinkSeconds: pending.thinkSeconds,
          createdAt: Date.now(),
          stopped: true,
        } satisfies ChatMessage)
      return { ...chat, updatedAt: Date.now(), messages: [...chat.messages, restored] }
    })
  }

  function newChat() {
    setQuery('')
    cancelGeneration()
    const chat = emptyChat(model)
    setChats((prev) => [chat, ...prev.filter((c) => c.messages.length > 0)])
    setActiveId(chat.id)
    setDraft('')
    inputRef.current?.focus()
    if (window.innerWidth <= 860) setSidebarOpen(false)
  }

  function selectChat(id: string) {
    if (busy) return
    setActiveId(id)
    if (window.innerWidth <= 860) setSidebarOpen(false)
  }

  function deleteChat(id: string) {
    if (runChatIdRef.current === id) cancelGeneration()
    setChats((prev) => {
      const next = prev.filter((c) => c.id !== id)
      if (!next.length) {
        const fresh = emptyChat(model)
        setActiveId(fresh.id)
        return [fresh]
      }
      if (id === activeId) setActiveId(next[0].id)
      return next
    })
  }

  async function typeText(full: string, setter: (value: string) => void, speed: number, runId: number) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setter(full)
      return true
    }
    setter('')
    for (let i = 1; i <= full.length; i += 1) {
      if (abortRef.current || runId !== runIdRef.current) {
        setter(full.slice(0, Math.max(i - 1, 0)))
        return false
      }
      setter(full.slice(0, i))
      const ch = full[i - 1]
      const delay = ch === '\n' ? speed * 2 : speed
      await new Promise((r) => window.setTimeout(r, delay))
    }
    return true
  }

  async function runAssistant(
    chatId: string,
    prompt: string,
    history: ChatMessage[],
    chosenModel: ModelId,
    options?: { lastReply?: string; regen?: number; previous?: ChatMessage },
  ) {
    const runId = ++runIdRef.current
    abortRef.current = false
    runChatIdRef.current = chatId
    const replyLang = detectLang(prompt)
    setPromptLang(replyLang)
    pendingRef.current = {
      chatId,
      lang: replyLang,
      thinking: '',
      thinkSeconds: 3,
      previous: options?.previous,
    }
    const prompts = history.filter((m) => m.role === 'user')
    const turn = prompts.length
    const previousPrompt = prompts.at(-2)?.content
    const lastReply = options?.lastReply ?? [...history].reverse().find((m) => m.role === 'assistant')?.content
    const result = generateReply({ prompt, previousPrompt, turn, model: chosenModel, lastReply, regen: options?.regen ?? 0 })
    setPhase(result.thinkSeconds ? 'thinking' : 'streaming')
    setThinkOpen(false)
    setLiveThinking('')
    setLiveReply('')
    setLiveThinkSeconds(result.thinkSeconds)
    liveThinkingRef.current = ''
    liveReplyRef.current = ''
    if (pendingRef.current) {
      pendingRef.current.thinking = result.thinking
      pendingRef.current.thinkSeconds = result.thinkSeconds
    }

    const stillCurrent = () => runId === runIdRef.current
    const stoppedNotice =
      replyLang === 'zh' ? '（生成已停止。承诺仍有效。）' : '(Generation stopped. The promise still stands.)'

    const thoughtOk = result.thinkSeconds === 0 || await typeText(
      result.thinking,
      (value) => {
        if (!stillCurrent()) return
        liveThinkingRef.current = value
        setLiveThinking(value)
      },
      chosenModel === 'yesgpt-mini' ? 8 : 14,
      runId,
    )
    if (!stillCurrent()) return
    if (!thoughtOk || abortRef.current) {
      finishAssistant(
        chatId,
        {
          thinking: liveThinkingRef.current || result.thinking,
          thinkSeconds: result.thinkSeconds,
          content: stoppedNotice,
          stopped: true,
        },
        runId,
      )
      return
    }

    await new Promise((r) => window.setTimeout(r, result.thinkSeconds * 180))
    if (!stillCurrent()) return
    if (abortRef.current) {
      finishAssistant(
        chatId,
        {
          thinking: result.thinking,
          thinkSeconds: result.thinkSeconds,
          content: stoppedNotice,
          stopped: true,
        },
        runId,
      )
      return
    }

    setPhase('streaming')
    setThinkOpen(false)
    const replyOk = await typeText(
      result.reply,
      (value) => {
        if (!stillCurrent()) return
        liveReplyRef.current = value
        setLiveReply(value)
      },
      chosenModel === 'yes-instant' ? 6 : 12,
      runId,
    )
    if (!stillCurrent()) return
    finishAssistant(
      chatId,
      {
        thinking: result.thinking,
        thinkSeconds: result.thinkSeconds,
        content: replyOk ? result.reply : liveReplyRef.current,
        stopped: !replyOk,
      },
      runId,
    )
  }

  function finishAssistant(
    chatId: string,
    payload: { thinking: string; thinkSeconds: number; content: string; stopped?: boolean },
    runId: number,
  ) {
    if (runId !== runIdRef.current) return
    const message: ChatMessage = {
      id: uid(),
      role: 'assistant',
      content: payload.content,
      thinking: payload.thinking,
      thinkSeconds: payload.thinkSeconds,
      createdAt: Date.now(),
      stopped: payload.stopped,
    }
    updateChat(chatId, (chat) => ({
      ...chat,
      updatedAt: Date.now(),
      messages: [...chat.messages, message],
    }))
    runChatIdRef.current = null
    pendingRef.current = null
    setLiveReply('')
    setLiveThinking('')
    setPhase('idle')
  }

  async function send(text: string) {
    setIdeas(false)
    const prompt = text.trim()
    if (!prompt || busy || !active) return
    if (home) composerY.current = inputRef.current?.form?.getBoundingClientRect().top ?? null
    const userMessage: ChatMessage = { id: uid(), role: 'user', content: prompt, createdAt: Date.now() }
    const nextMessages = [...active.messages, userMessage]
    updateChat(active.id, (chat) => ({
      ...chat,
      title: chat.messages.length === 0 ? titleFromPrompt(prompt) : chat.title,
      model,
      updatedAt: Date.now(),
      messages: nextMessages,
    }))
    setDraft('')
    await runAssistant(active.id, prompt, nextMessages, model)
  }

  async function regenerate() {
    if (!active || busy) return
    const lastUserIndex = [...active.messages].map((m) => m.role).lastIndexOf('user')
    if (lastUserIndex < 0) return
    const prompt = active.messages[lastUserIndex].content
    const previous = active.messages[lastUserIndex + 1]
    const trimmed = active.messages.slice(0, lastUserIndex + 1)
    regenRef.current += 1
    updateChat(active.id, (chat) => ({ ...chat, messages: trimmed, updatedAt: Date.now() }))
    await runAssistant(active.id, prompt, trimmed, model, {
      lastReply: previous?.content,
      regen: regenRef.current,
      previous,
    })
  }

  function stop() {
    abortRef.current = true
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setToast(lang === 'zh' ? '已复制。内容依然没有答案。' : 'Copied. Still no actual answer inside.')
    } catch {
      setToast(lang === 'zh' ? '复制失败，但热情还在。' : 'Copy failed, enthusiasm intact.')
    }
  }

  function onThumbsDown(message: ChatMessage) {
    const messageLang = detectLang(message.content) === 'zh' || /[\u3400-\u9FFF]/.test(message.content) ? 'zh' : 'en'
    setToast(thumbsDownMessage(messageLang))
  }

  const disclaimer = zh ? 'YesGPT 是个玩笑。它会同意你说的一切。' : 'YesGPT is a parody. It agrees with everything you say.'
  return (
    <div className={`app ${sidebarOpen ? 'sidebar-open' : ''}`}>
      <aside inert={!sidebarOpen} className="sidebar" aria-label="Chat history">
        <div className="sidebar-top">
          <button className="brand" aria-label="About YesGPT" onClick={() => setAboutOpen(true)}>
            <svg viewBox="0 0 32 32" width="27" height="27" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a13 13 0 1 0 21 3M10 14l6 6L28 5"/></svg>
          </button>
          <button className="icon-btn" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar">
            <PanelIcon />
          </button>
        </div>
        <div className="nav">
          <button className="new-chat" onClick={newChat}>
            <EditIcon />
            {lang === 'zh' ? '新对话' : 'New chat'}
          </button>
        </div>
          <label className="search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/></svg>
            <input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={zh ? '搜索聊天' : 'Search chats'} aria-label="Search chats"/>
          </label>
        <div className="sidebar-label">{lang === 'zh' ? '最近' : 'Recents'}</div>
        <div className="chat-list">
          {chats
            .filter(c => c.messages.length && (!query.trim() || c.messages.some(m => m.content.toLowerCase().includes(query.trim().toLowerCase()))))
            .map((chat) => (
              <div key={chat.id} className={`chat-item ${chat.id === active?.id ? 'active' : ''}`}>
                <button className="chat-item-main" onClick={() => selectChat(chat.id)}>
                  {chat.title === 'New chat' ? (lang === 'zh' ? '新对话' : 'New chat') : chat.title}
                </button>
                <button
                  className="chat-delete"
                  onClick={() => deleteChat(chat.id)}
                  aria-label="Delete chat"
                  tabIndex={chat.id === active?.id ? 0 : -1}
                >
                  ×
                </button>
              </div>
            ))}
        </div>
        <div className="sidebar-foot">
          <button
            className="ghost"
            onClick={() => {
              setAboutOpen(true)
              if (window.innerWidth <= 860) setSidebarOpen(false)
            }}
          >
            {lang === 'zh' ? '关于 YesGPT' : 'About YesGPT'}
          </button>
          <a className="ghost" href="https://github.com/J1mmyHuang/yesgpt" target="_blank" rel="noreferrer">
            Source
          </a>
        </div>
      </aside>

      {sidebarOpen ? <button className="scrim" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar overlay" /> : null}

      <main className={home ? "main home" : "main"}>
        <header className="topbar">
          <div className="topbar-left">
            {!sidebarOpen ? (
              <button className="icon-btn" onClick={() => setSidebarOpen(true)} aria-label="Open sidebar">
                <PanelIcon />
              </button>
            ) : null}
            <div className="model-wrap">
              <button className="model-btn" onClick={() => setModelOpen((v) => !v)} aria-expanded={modelOpen}>
                <span className="model-name">YesGPT</span>
                <span className="model-tag">{currentModel.name.replace(/^YesGPT[- ]/, '')}</span>
                <ChevronIcon />
              </button>
              {modelOpen ? (
                <div className="model-menu" aria-label="Models">
                  {MODELS.map((item) => (
                    <button
                      key={item.id}
                      className={`model-option ${item.id === model ? 'active' : ''}`}
                      onClick={() => {
                        setModel(item.id)
                        setModelOpen(false)
                      }}
                    >
                      <strong>
                        {item.name} {model === item.id && '✓'}
                      </strong>
                      <em>{item.blurb[lang]}</em>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
          <div className="bar-actions">
          <button className="icon-btn" title={zh ? '新对话' : 'New chat'} aria-label="New chat" onClick={newChat}><EditIcon /></button>
          <button
            className="icon-btn"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
          </div>
        </header>

        <div className="thread" ref={scrollerRef}>
          {!home && (
            <div className="messages">
              {active?.messages.map((message, index) => (
                <article key={message.id} className={`msg ${message.role}`}>
                  <div className="bubble">
                    {message.role === 'assistant' && message.thinking && message.thinkSeconds !== 0 ? (
                      <ThinkingBlock
                        lang={detectLang(message.thinking || message.content)}
                        seconds={message.thinkSeconds ?? 3}
                        text={message.thinking}
                      />
                    ) : null}
                    {message.role === 'user' ? <div className="user-text">{message.content}</div> : <Markdown text={message.content} />}
                    {message.role === 'user' && index === active.messages.length - 1 && !busy ? (
                      <div className="actions">
                        <button onClick={regenerate} aria-label="Regenerate">
                          <RegenIcon />
                        </button>
                      </div>
                    ) : null}
                    {message.role === 'assistant' ? (
                      <div className="actions">
                        <button onClick={() => copyText(message.content)} aria-label="Copy">
                          <CopyIcon />
                        </button>
                        {index === active.messages.length - 1 ? (
                          <button onClick={regenerate} aria-label="Regenerate" disabled={busy}>
                            <RegenIcon />
                          </button>
                        ) : null}
                        <button onClick={() => setToast(lang === 'zh' ? '谢谢夸奖！我会继续答应。' : 'Thanks! I will keep agreeing.')} aria-label="Thumbs up">
                          <UpIcon />
                        </button>
                        <button onClick={() => onThumbsDown(message)} aria-label="Thumbs down">
                          <DownIcon />
                        </button>
                      </div>
                    ) : null}
                  </div>
                </article>
              ))}

              {phase !== 'idle' ? (
                <article className="msg assistant live">
                  <div className="bubble">
                    {phase === 'thinking' ? (
                      <div className="thinking-live">
                        <button className="think-toggle" onClick={() => setThinkOpen((v) => !v)}>
                          <span className="pulse" />
                          {promptLang === 'zh' ? '正在深度思考…' : 'Thinking…'}
                        </button>
                        {thinkOpen ? <pre className="think-body">{liveThinking}</pre> : null}
                      </div>
                    ) : (
                      <>
                        {liveThinkSeconds > 0 && <ThinkingBlock lang={promptLang} seconds={liveThinkSeconds} text={liveThinking} defaultOpen={thinkOpen} />}
                        <Markdown text={liveReply} />
                        <span className="caret" />
                      </>
                    )}
                  </div>
                </article>
              ) : null}
            </div>
          )}
        </div>

        <footer className="composer-wrap">
          {home && <h1>{zh ? '今天想让我赞同什么？' : 'What can I agree with today?'}</h1>}
          {counter && (
            <div className="counter">
              <button className="chip" onClick={() => send(counter)}>
                {lang === 'zh' ? '改口试试' : 'Change your mind'} ↻ &nbsp;{counter}
              </button>
            </div>
          )}
          <form
            className="composer"
            onSubmit={(e) => {
              e.preventDefault()
              void send(draft)
            }}
          >
            <div className="tools">
              <button type="button" aria-label={zh ? '示例问题' : 'Prompt ideas'} className="icon-btn" aria-expanded={ideas} onClick={()=>setIdeas(!ideas)}><PlusIcon /></button>
              {ideas && <div className="idea-menu">{STARTERS.map(item =>
                <button key={item.en[0]} type="button" onClick={()=>{setDraft(item[lang][0]); setIdeas(false); inputRef.current?.focus()}}>{item[lang][0]}</button>
              )}</div>}
            </div>
            <textarea
              ref={inputRef}
              rows={1}
              value={draft}
              aria-label={zh ? '发送消息' : 'Message YesGPT'}
              placeholder={zh ? '有问题，尽管问' : 'Ask anything'}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                  e.preventDefault()
                  void send(draft)
                }
              }}
            />
            {busy ? (
              <button type="button" className="send stop" onClick={stop} aria-label="Stop">
                <StopIcon />
              </button>
            ) : (
              <button type="submit" className="send" disabled={!draft.trim()} aria-label="Send">
                <SendIcon />
              </button>
            )}
          </form>
          {home && <div className="chips">
            {STARTERS.map(chip => <button key={chip.en[0]} className="chip" onClick={()=>send(chip[lang][0])}>{chip[lang][0]}</button>)}
          </div>}
        </footer>
        <p className="disclaimer">{disclaimer}</p>
      </main>

      {toast ? <div className="toast">{toast}</div> : null}

      {aboutOpen ? (
        <div className="modal-scrim" onClick={() => setAboutOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>YesGPT</h2>
            <p>
              {lang === 'zh'
                ? '这是一个纯前端恶搞聊天页。回复是预先写好、在浏览器里挑选的，没有任何 AI 服务会收到你的消息。'
                : 'This is a pure-frontend parody chat. Replies are written in advance and picked in your browser. No AI service receives your messages.'}
            </p>
            <p>
              {lang === 'zh' ? '灵感来自 ' : 'Inspired by '}
              <a href="https://www.daniellitt.com/research-preview/" target="_blank" rel="noreferrer">
                Daniel Litt · Claudn’t
              </a>{' · '}
              <a href="https://news.ycombinator.com/item?id=50972693" target="_blank" rel="noreferrer">
                {lang === 'zh' ? 'Hacker News 讨论' : 'Hacker News discussion'}
              </a>
            </p>
            <p>
              Licensed under AGPL-3.0. <a href="https://github.com/J1mmyHuang/yesgpt">Source</a>
            </p>
            <button className="new-chat" onClick={() => setAboutOpen(false)}>
              OK
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function ThinkingBlock({
  lang,
  seconds,
  text,
  defaultOpen = false,
}: {
  lang: Lang
  seconds: number
  text: string
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="thinking">
      <button className="think-toggle" onClick={() => setOpen((v) => !v)}>
        {lang === 'zh' ? `已深度思考 ${seconds} 秒` : `Thought for ${seconds}s`}
        <ChevronIcon />
      </button>
      {open ? <pre className="think-body">{text}</pre> : null}
    </div>
  )
}

function EditIcon() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round"><path d="M12 4H7a4 4 0 0 0-4 4v9a4 4 0 0 0 4 4h9a4 4 0 0 0 4-4v-5M17.5 3.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>
}
function PanelIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
    </svg>
  )
}
function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}
function ChevronIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}
function SunIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
    </svg>
  )
}
function MoonIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4 7 7 0 0 0 20 14.5z" />
    </svg>
  )
}
function CopyIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M4 16V6a2 2 0 0 1 2-2h10" />
    </svg>
  )
}
function RegenIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M20 12a8 8 0 1 1-2.2-5.5" />
      <path d="M20 4v6h-6" />
    </svg>
  )
}
function UpIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M7 11v9H4v-9h3zm3 9h7.2a2 2 0 0 0 2-1.7l1-6A2 2 0 0 0 18.2 10H14l.6-3.2A2 2 0 0 0 12.6 4L10 11v9z" />
    </svg>
  )
}
function DownIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M17 13V4h3v9h-3zm-3-9H6.8a2 2 0 0 0-2 1.7l-1 6A2 2 0 0 0 5.8 14H10l-.6 3.2A2 2 0 0 0 11.4 20L14 13V4z" />
    </svg>
  )
}
function SendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 20V4m-7 7 7-7 7 7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
function StopIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
      <rect width="12" height="12" rx="2" />
    </svg>
  )
}
