import { memo, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { Bolt, ModelSlider } from './ModelSlider'
import { Tooltip } from './Tooltip'
import { Picker } from './Picker'
import { LiveThought } from './LiveThought'
import { suggestions, parseCommand } from './commands'
import { Mark } from './Mark'
import type { ReactNode } from 'react'
import { generateReply, thumbsDownMessage } from './engine/generate'
import { counterFor } from './engine/context'
import { MODELS, findModel } from './engine/library'
import { IDEAS, drawIdeas } from './engine/ideas'
import { Markdown } from './markdown'
import { Card } from './Card'
import { getSnapshot, subscribe, persist, clearSaved, loadModel, loadTheme, pref, save, uid } from './storage'
import type { Chat, ChatMessage, ModelId, Lang } from './types'

const accents=[
  {id:'blue',zh:'蓝色',en:'Blue'},
  {id:'purple',zh:'紫色',en:'Purple'},
  {id:'green',zh:'绿色',en:'Green'},
  {id:'rose',zh:'玫红',en:'Rose'},
  {id:'orange',zh:'橙色',en:'Orange'},
  {id:'yellow',zh:'黄色',en:'Yellow'},
] as const
function initialLanguage():Lang{
  const saved=pref('lang')
  if(saved==='zh'||saved==='en')return saved
  // Respect the browser's ordered preferences, including script and region tags.
  const languages=navigator.languages?.length?navigator.languages:[navigator.language]
  for(const tag of languages){
    const code=tag?.split('-')[0].toLowerCase()
    if(code==='zh'||code==='en')return code
  }
  return 'en'
}
// iPadOS can identify as a Mac when Safari requests the desktop site.
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)
  ||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1)
const narrow=()=>window.innerWidth<1024
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const modelName=(id:ModelId)=>findModel(id)?.name??'YesGPT'
const fresh=(model:ModelId,temporary=false):Chat=>({
  id:uid(),title:'',createdAt:Date.now(),updatedAt:Date.now(),model,messages:[],temporary
})
const Body=memo(function Body({message}:{message:ChatMessage}){
  return message.role==='user'?<div className="user-text">{message.content}</div>:<Markdown text={message.content}/>
})
function Dialog({title,close,children,zh}:{title:string,close:()=>void,children:ReactNode,zh:boolean}){
  const ref=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const el=ref.current!
    el.showModal()
    el.querySelector<HTMLInputElement>('input[type=search]')?.focus()
    return ()=>el.close()
  },[])
  return <dialog className="sheet" ref={ref} aria-labelledby="sheet-title" onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="sheet-pad">
      <header><h2 id="sheet-title">{title}</h2><button className="icon-btn" aria-label={zh?'关闭':'Close'} onClick={close}>×</button></header>
      {children}
    </div>
  </dialog>
}
type Run={regen:number,chat:Chat,user:ChatMessage,old?:ChatMessage,model:ModelId,thinking:string,partial:string,abort:AbortController,started:number,duration:number,waited:number,skip?:()=>void}
type Panel='search'|'shortcuts'|'about'|'clear'|'export'|'card'|'more'|'copy'|'ideas'
type Draft={text:string,start:number,end:number,literal?:boolean}
const emptyDraft={text:'',start:0,end:0}
const sessionKey='yesgpt-drafts-v2'
function readDrafts():Record<string,Draft>{
  try{
    const source=JSON.parse(sessionStorage.getItem(sessionKey)||'{}')
    return Object.fromEntries(Object.entries(source as Record<string,Draft>).filter(([,v])=>typeof v?.text==='string'))
  }catch{return {}}
}
function download(chats:Chat[]){
  const url=URL.createObjectURL(new Blob([JSON.stringify(chats,null,2)],{type:'application/json'}))
  const a=document.createElement('a')
  a.download='YesGPT-history.json'
  a.href=url
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),3000)
}
export default function App(){
  const {chats,ready,memory,warning}=useSyncExternalStore(subscribe,getSnapshot)
  const [lang,setLang]=useState<Lang>(initialLanguage)
  const zh=lang==='zh'
  const [theme,setTheme]=useState(loadTheme)
  const [autoTheme,setAutoTheme]=useState(()=>!['dark','light'].includes(pref('theme')??''))
  const [paper,setPaper]=useState(()=>pref('paper')==='1')
  useEffect(()=>{
    if(!autoTheme)return
    const scheme=matchMedia('(prefers-color-scheme: dark)')
    const sync=()=>setTheme(scheme.matches?'dark':'light')
    sync()
    scheme.addEventListener('change',sync)
    return ()=>scheme.removeEventListener('change',sync)
  },[autoTheme])
  useLayoutEffect(()=>{
    document.documentElement.dataset.paper=String(paper)
    save('paper',paper?'1':'0')
  },[paper])
  const [accent,setAccent]=useState(()=>{
    const saved=pref('accent')
    return accents.find(a=>a.id===saved)??accents[0]
  })
  useLayoutEffect(()=>{
    document.documentElement.dataset.accent=accent.id
  },[accent])
  const [model,setModel]=useState(loadModel)
  const lastAstra=useRef<ModelId>('yes-instant')
  useEffect(()=>{if(model.startsWith('yes-'))lastAstra.current=model},[model])
  const [fast,setFast]=useState(()=>pref('fast')==='1')
  const [small,setSmall]=useState(narrow)
  const [sidebar,setSidebar]=useState(()=>!narrow()&&pref('sidebar')!=='0')
  const [dismissed,dismiss]=useState(false)
  const [highlight,setHighlight]=useState(0)
  const [typing,setTyping]=useState(false)
  const [menu,setMenu]=useState(false)
  const [wideEditor,setWideEditor]=useState(false)
  const [shortcutFilter,setShortcutFilter]=useState('')
  const [copied,setCopied]=useState('')
  const [pins,setPins]=useState<string[]>(()=>{
    try{
      const ids:unknown=JSON.parse(pref('pins')||'[]')
      return Array.isArray(ids)?ids.filter(id=>typeof id==='string'):[]
    }catch{return []}
  })
  function updatePins(ids:string[]){
    setPins(ids)
    save('pins',JSON.stringify(ids))
  }
  useEffect(()=>{
    if(!copied)return
    const timer=setTimeout(()=>setCopied(''),1800)
    return ()=>clearTimeout(timer)
  },[copied])
  const [panel,setPanel]=useState<Panel>()
  const [chosen,setChosen]=useState<Chat>()
  const [share,setShare]=useState<ChatMessage[]>([])
  const [copyText,setCopyText]=useState('')
  const [query,setQuery]=useState('')
  const [notice,setNotice]=useState('')
  const [undo,setUndo]=useState<(Chat & {draft?:Draft,wasPinned:boolean})>()
  const [fallback,setFallback]=useState(()=>fresh(loadModel()))
  const [blanks,setBlanks]=useState<Chat[]>(()=>Object.entries(readDrafts()).filter(([,d])=>d?.text).map(([id])=>({...fresh(loadModel()),id})))
  // Temporary content has no entry in the normal chat or draft collections.
  const [temporary,setTemporary]=useState<Chat>()
  const [privateDraft,setPrivateDraft]=useState<Draft>(emptyDraft)
  const privateId=useRef<string | undefined>(undefined)
  const [selected,setSelected]=useState('')
  const [drafts,setDrafts]=useState(readDrafts)
  const [live,setLive]=useState<Run>()
  const [away,setAway]=useState(false)
  const [announce,setAnnounce]=useState('')
  const [ideas,setIdeas]=useState(()=>drawIdeas())
  const run=useRef<Run|undefined>(undefined)
  const input=useRef<HTMLTextAreaElement>(null)
  const thread=useRef<HTMLDivElement>(null)
  const footer=useRef<HTMLElement>(null)
  const openSide=useRef<HTMLButtonElement>(null)
  const closeSide=useRef<HTMLButtonElement>(null)
  const modelBtn=useRef<HTMLButtonElement>(null)
  const initial=useRef(true)
  const follow=useRef(true)
  const moved=useRef<number | undefined>(undefined)
  const saved=chats.filter(c=>!c.temporary&&c.messages.length)
  const local=blanks.filter(c=>!chats.some(x=>x.id===c.id))
  const list=[...saved,...local.filter(c=>c.messages.length||drafts[c.id]?.text)].sort((a,b)=>b.updatedAt-a.updatedAt)
  const regular=[...saved,...local,fallback].find(c=>c.id===selected)??list[0]??blanks[0]??fallback
  const active=temporary??regular
  const id=active.id
  useEffect(()=>{if(ready && selected && selected!==regular.id)setSelected(regular.id)},[ready,selected,regular.id])
  const current=live?.chat.id===id?live:undefined
  const messages=active.messages
  const home=!messages.length&&!current
  const latest=messages.at(-1)
  const draft=temporary?privateDraft:(drafts[id]??emptyDraft)
  const counter=latest?.role==='assistant'&&!latest.stopped&&!latest.sensitive&&!live&&!draft.text&&!wideEditor
    ?counterFor(messages.at(-2)?.content??''):undefined
  const visible=list.filter(c=>!query.trim()||[c.title,...c.messages.map(m=>m.content)].some(t=>t.toLowerCase().includes(query.trim().toLowerCase())))
  const title=(chat:Chat)=>chat.title||(zh?'草稿':'Draft')
  function setDraft(text:string,start=text.length,end=start,literal=draft.literal&&text.startsWith('/')){
    const next={text,start,end,literal}
    if(active.temporary){
      if(privateId.current===id)setPrivateDraft(next)
      return
    }
    setDrafts(d=>({...d,[id]:next}))
  }
  function toggleSide(on:boolean){
    if(!small){
      if(!on)input.current?.focus({preventScroll:true})
      setSidebar(on)
      save('sidebar',on?'1':'0')
      return
    }
    // Focus the newly mounted toggle before the next input event.
    flushSync(()=>setSidebar(on))
    const target=on?closeSide:openSide
    target.current?.focus({preventScroll:true})
  }
  function endTemporary(){
    if(!privateId.current)return
    privateId.current=undefined
    if(run.current?.chat.temporary){
      run.current.abort.abort()
      run.current=undefined
      setLive(undefined)
    }
    setTemporary(undefined)
    setPrivateDraft(emptyDraft)
    setCopied('')
    setAnnounce('')
    setNotice('')
    setPanel(undefined)
    setShare([])
    setCopyText('')
    setQuery('')
    moved.current=undefined
  }
  useEffect(()=>{
    // Clear before the browser snapshots this page for back/forward navigation.
    const leave=()=>{if(privateId.current)flushSync(endTemporary)}
    window.addEventListener('pagehide',leave)
    return ()=>window.removeEventListener('pagehide',leave)
  },[])
  function select(next:string){
    endTemporary()
    setQuery('')
    setWideEditor(false)
    setSelected(next)
    if(small)setSidebar(false)
    setPanel(undefined)
    setMenu(false)
    requestAnimationFrame(()=>{if(!small&&!document.querySelector('dialog[open]'))input.current?.focus()})
  }
  function newChat(temp=false,privateText=''){
    endTemporary()
    setWideEditor(false)
    const next=fresh(model,temp)
    setQuery('')
    if(temp){
      privateId.current=next.id
      setPrivateDraft({text:privateText,start:privateText.length,end:privateText.length})
      setTemporary(next)
      setMenu(false)
      setPanel(undefined)
      if(small)setSidebar(false)
      else requestAnimationFrame(()=>input.current?.focus())
      return
    }
    setBlanks(prev=>[next,...(drafts[fallback.id]?.text&&!prev.some(c=>c.id===fallback.id)?[fallback]:[]),...prev.filter(c=>!!drafts[c.id]?.text)])
    select(next.id)
  }
  useEffect(()=>{
    if(ready&&initial.current){
      initial.current=false
      setSelected(regular.id)
      setBlanks(prev=>prev.filter(b=>!chats.some(c=>c.id===b.id)))
    }
  },[ready,regular.id])
  useEffect(()=>{
    if(!ready)return
    const storable=Object.entries(drafts).filter(([,v])=>v?.text&&(v.literal||!/^\/temp(?:\s|$)/i.test(v.text)))
    try{sessionStorage.setItem(sessionKey,JSON.stringify(Object.fromEntries(storable)))}catch{ /* current tab keeps drafts in memory */ }
  },[drafts,ready])
  useEffect(()=>{
    document.documentElement.lang=zh?'zh-CN':'en'
    document.documentElement.dataset.theme=theme
    save('theme',autoTheme?'system':theme)
    save('model',model)
    save('fast',fast?'1':'0')
  },[theme,model,zh,fast,autoTheme])
  useEffect(()=>{
    if(!notice)return
    const h=setTimeout(()=>setNotice(''),3500)
    return ()=>clearTimeout(h)
  },[notice])
  useEffect(()=>{
    if(!undo)return
    const h=setTimeout(()=>setUndo(undefined),8500)
    return ()=>clearTimeout(h)
  },[undo])
  useEffect(()=>{
    const viewport=window.visualViewport
    const resize=()=>{
      if(viewport&&viewport.scale===1){
        document.documentElement.style.setProperty('--vh',viewport.height+'px')
        document.documentElement.style.setProperty('--offset',viewport.offsetTop+'px')
        document.documentElement.classList.toggle('compact',viewport.height<500)
      }
      if(narrow()!==small){setSmall(narrow());setSidebar(!narrow()&&pref('sidebar')!=='0')}
    }
    resize()
    const outside=(e:PointerEvent)=>{if(!(e.target as Element).closest('.model-wrap'))setMenu(false)}
    const key=(e:KeyboardEvent)=>{
      if(e.key==='Tab'&&small&&sidebar&&!panel){
        const controls=document.querySelectorAll<HTMLElement>('.sidebar button,.sidebar input,.sidebar a')
        const first=controls[0],last=controls[controls.length-1]
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}
        if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}
      }
      if(e.key!=='Escape'||e.shiftKey||panel||e.isComposing||e.keyCode===229)return
      if(menu){setMenu(false);modelBtn.current?.focus()}
      else if(small&&sidebar)toggleSide(false)
    }
    document.addEventListener('pointerdown',outside)
    document.addEventListener('keydown',key)
    window.addEventListener('resize',resize)
    viewport?.addEventListener('resize',resize)
    viewport?.addEventListener('scroll',resize)
    return ()=>{
      document.removeEventListener('pointerdown',outside)
      document.removeEventListener('keydown',key)
      window.removeEventListener('resize',resize)
      viewport?.removeEventListener('resize',resize)
      viewport?.removeEventListener('scroll',resize)
    }
  },[small,menu,panel,sidebar])
  useLayoutEffect(()=>{
    const t=input.current
    if(!t)return
    const form=t.form!
    const button=modelBtn.current!
    let width=-1,modelWidth=-1
    function fit(){
      const area=t!
      if(width===form.clientWidth&&modelWidth===button.offsetWidth)return
      width=form.clientWidth
      modelWidth=button.offsetWidth
      // Measure the single row first so deleting text can collapse the controls again.
      form.classList.remove('expanded')
      area.style.removeProperty('height')
      if(!area.value)return
      if(wideEditor){
        form.classList.add('expanded')
        return
      }
      if(area.value.includes('\n')||area.scrollHeight>area.clientHeight+1){
        form.classList.add('expanded')
        area.style.height=Math.min(area.scrollHeight,160)+'px'
      }
    }
    fit()
    const observer=new ResizeObserver(fit)
    observer.observe(form)
    observer.observe(button)
    if(moved.current!==undefined&&t.form&&!reduced()){
      const y=moved.current-t.form.getBoundingClientRect().top
      t.form.animate([{transform:'translateY('+y+'px)'},{transform:'none'}],{duration:310,easing:'cubic-bezier(.2,.8,.2,1)'})
    }
    moved.current=undefined
    return ()=>observer.disconnect()
  },[id,draft.text,home,ready,small,model,fast,lang,wideEditor])
  useLayoutEffect(()=>{setWideEditor(false)},[id])
  // Opening the page or a new chat brings new examples. They hold still otherwise.
  useLayoutEffect(()=>setIdeas(previous=>drawIdeas(previous)),[id])
  useLayoutEffect(()=>{if(!draft.text)setWideEditor(false)},[draft.text])
  useLayoutEffect(()=>{
    follow.current=true
    setAway(false)
    dismiss(false)
    setHighlight(0)
    setTyping(document.activeElement===input.current)
    input.current?.setSelectionRange(draft.start,draft.end)
  },[id,ready])
  function bottom(){
    const el=thread.current
    if(el)el.scrollTop=el.scrollHeight
    follow.current=true
    setAway(false)
  }
  // In a mobile chat the scrollport extends behind the composer. Reserve its
  // actual height at the end of the log, including suggestions and safe areas.
  useLayoutEffect(()=>{
    const list=thread.current,bar=footer.current
    if(!small||home||wideEditor||!list||!bar)return
    const syncInset=()=>{
      list.style.setProperty('--composer-inset',bar.offsetHeight+'px')
      if(follow.current)list.scrollTop=list.scrollHeight
    }
    syncInset()
    const observer=new ResizeObserver(syncInset)
    observer.observe(bar,{box:'border-box'})
    observer.observe(list)
    return ()=>{
      observer.disconnect()
      list.style.removeProperty('--composer-inset')
    }
  },[small,home,wideEditor,ready])
  // The live turn already includes its prompt. Saving the prompt can refresh
  // the history before the browser delivers a user's pending scroll event.
  const visibleTurn=current??messages
  useLayoutEffect(()=>{
    if(follow.current)bottom()
  },[visibleTurn,id,ready])
  useEffect(()=>{
    if(!run.current)return
    const job=run.current
    if(!job.chat.temporary&&job.chat.id!==fallback.id&&!chats.some(c=>c.id===job.chat.id)&&!blanks.some(c=>c.id===job.chat.id)){
      job.abort.abort()
      run.current=undefined
      setLive(undefined)
    }
  },[chats,blanks,fallback.id])
  function write(chat:Chat,delta:ChatMessage[]){
    if(chat.temporary){
      if(privateId.current===chat.id)setTemporary(chat)
    }else{
      void persist(chat,delta)?.then(()=>{
        setBlanks(prev=>prev.filter(c=>c.id!==chat.id))
        setFallback(prev=>prev.id===chat.id?fresh(model):prev)
      })
    }
  }
  function finish(job:Run,stopped=false,joke?:string){
    if(run.current!==job)return
    job.abort.abort()
    const previous=job.old
    const answer:ChatMessage=stopped&&previous ? previous : {
      id:previous?.id??uid(),role:'assistant',model:job.model,createdAt:Date.now(),replyTo:job.user.id,
      content:job.partial||(zh?'（已停止）':'(Stopped)'),stopped,joke,
      thinking:stopped?'':job.thinking,thinkSeconds:Math.round(job.waited/1000),
      sensitive:job.user.sensitive,regen:job.regen
    }
    const data={...job.chat,updatedAt:Date.now(),messages:[...job.chat.messages.filter(m=>m.id!==answer.id),answer]}
    write(data,[job.user,answer])
    run.current=undefined
    setLive(undefined)
    setAnnounce(stopped?(zh?'已停止':'Stopped'):answer.content)
  }
  async function send(text:string,retry=false,selectedModel=model,quick=fast){
    const prompt=text.trim()
    if(!prompt||run.current||!ready)return
    const old=retry&&latest?.role==='assistant'?latest:undefined
    const base=messages.filter(m=>m.id!==old?.id)
    const user:ChatMessage=retry?{...base.at(-1)!}:{role:'user',id:uid(),createdAt:Date.now(),content:prompt}
    if(user?.role!=='user')return
    const chosenModel=findModel(old?.model)?.id??selectedModel
    const history=(retry?base.slice(0,-1):base).filter(m=>m.role==='user').map(m=>m.content)
    const regen=old ? (old.regen ?? 0)+1 : 0
    const result=generateReply({prompt,model:chosenModel,turn:history.length+1,previousPrompt:history.at(-1),
      history,lastReply:old?.content??latest?.content,locale:lang,
      recentJokes:messages.flatMap(m=>m.joke?[m.joke]:[]).slice(-4),regen})
    if(result.sensitive)user.sensitive=true
    // A retry may be the first time an older prompt is recognised as sensitive.
    const preview=Array.from(prompt).slice(0,36).join('')
    const autoTitle=!active.title||(!history.length&&active.title===preview)
    const title=user.sensitive&&autoTitle?(zh?'私人对话':'Private chat'):active.title||preview
    const chat={...active,model:chosenModel,title,updatedAt:Date.now(),messages:retry?[...base.slice(0,-1),user]:[...base,user]}
    const duration=reduced()?0:quick?Math.min(result.thinkSeconds,chosenModel==='yes-pro'?2:1)*1000:result.thinkSeconds*1000
    const job:Run={regen,chat,user,old,model:chosenModel,duration,waited:0,thinking:result.thinking,partial:'',abort:new AbortController(),started:performance.now()}
    run.current=job
    setAnnounce('')
    if(!retry){
      if(home)moved.current=input.current?.form?.getBoundingClientRect().top
      setDraft('')
      write(chat,[user])
    }
    follow.current=true
    setLive({...job})
    const pause=(ms:number,canSkip=false)=>new Promise<void>(resolve=>{
      const signal=job.abort.signal
      const done=()=>{clearTimeout(timer);signal.removeEventListener('abort',done);resolve()}
      const timer=setTimeout(done,ms)
      if(canSkip)job.skip=done
      signal.addEventListener('abort',done,{once:true})
    })
    if(duration){
      await pause(duration,true)
      job.skip=undefined
      job.waited=performance.now()-job.started
    }
    if(job.abort.signal.aborted)return
    if(!result.sensitive&&!reduced()){
      // Give the punchline a beat after the apparently complete answer.
      const parts=result.joke?.startsWith('aside-') ? result.reply.split('\n\n') : [result.reply]
      const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter(lang,{granularity:'grapheme'}):null
      for(const [part,text] of parts.entries()){
        if(part){
          await pause(quick?150:420)
          if(job.abort.signal.aborted)return
          job.partial+='\n\n'
        }
        const units=segmenter?Array.from(segmenter.segment(text),s=>s.segment):Array.from(text)
        const step=Math.max(quick?8:part?2:chosenModel==='yes-instant'?4:2,Math.ceil(units.length/(quick?36:80)))
        for(let i=0;i<units.length;i+=step){
          if(job.abort.signal.aborted)return
          job.partial+=units.slice(i,i+step).join('')
          setLive({...job})
          await pause(28)
        }
      }
    }
    job.partial=result.reply
    finish(job,false,result.joke)
  }
  function remove(chat:Chat){
    if(chat.temporary)return
    if(run.current?.chat.id===chat.id){
      run.current.abort.abort()
      run.current=undefined
      setLive(undefined)
    }
    if(pins.includes(chat.id))updatePins(pins.filter(pin=>pin!==chat.id))
    setUndo({...chat,draft:drafts[chat.id],wasPinned:pins.includes(chat.id)})
    setDrafts(d=>{const next={...d};delete next[chat.id];return next})
    setPanel(undefined)
    setBlanks(prev=>prev.filter(c=>c.id!==chat.id))
    if(chat.messages.length)void persist(chat,[],'remove')
    if(chat.id===id){
      const next=fresh(model)
      setBlanks(prev=>[next,...prev])
      select(next.id)
    }else if(small)setSidebar(false)
  }
  function restore(){
    if(!undo)return
    const {draft:previousDraft,wasPinned,...restored}=undo
    if(wasPinned&&!pins.includes(restored.id))updatePins([restored.id,...pins])
    if(previousDraft)setDrafts(d=>({...d,[undo.id]:previousDraft}))
    if(!undo.messages.length)setBlanks(prev=>[restored,...prev])
    else {setBlanks(prev=>[restored,...prev]);void persist(restored,[],'restore')?.then(()=>setBlanks(prev=>prev.filter(c=>c.id!==restored.id)))}
    select(undo.id)
    setQuery('')
    setUndo(undefined)
  }
  function clear(){
    run.current?.abort.abort()
    run.current=undefined
    setLive(undefined)
    void clearSaved().then(()=>setNotice(getSnapshot().memory?(zh?'存储不可用，请检查浏览器中保留的记录':'Storage unavailable. Check saved site data.'):(zh?'已清空聊天':'Chats cleared')))
    setUndo(undefined)
    try { localStorage.removeItem('yesgpt-chats') } catch { /* blocked */ }
    setDrafts({})
    updatePins([])
    const blank=fresh(model)
    setBlanks([blank])
    setFallback(fresh(model))
    select(blank.id)
    setQuery('')

  }
  async function copy(m:ChatMessage){
    const source=privateId.current
    const value=(m.model?modelName(m.model)+'\n\n':'')+m.content
    try{await navigator.clipboard.writeText(value);if(source===privateId.current){setCopied(m.id);setAnnounce(zh?'已复制':'Copied')}}
    catch{if(source===privateId.current){setCopyText(value);setPanel('copy')}}
  }
  const close=()=>{setPanel(undefined);setQuery('');setShortcutFilter('');setShare([]);setCopyText('');setChosen(undefined)}
  const tempLabel=temporary?(zh?'结束临时聊天':'End temporary chat'):(zh?'临时聊天':'Temporary chat')
  const mic=zh?'听写':'Dictation'
  const voice=zh?'语音':'Voice'
  const names={
    search:zh?'搜索聊天':'Search chats',
    shortcuts:zh?'键盘快捷键':'Keyboard shortcuts',
    about:zh?'设置与隐私':'Settings & privacy',clear:zh?'清空聊天？':'Clear chats?',
    card:zh?'预览分享卡片':'Preview card',more:zh?'聊天选项':'Chat options',
    export:zh?'导出聊天':'Export chats',copy:zh?'长按复制':'Select and copy',ideas:zh?'试试这些':'Prompt ideas'
  }
  function option(item:typeof MODELS[number]){
    return <button type="button" key={item.id} className={'model-option'+(model===item.id?' active':'')} aria-pressed={model===item.id}
      onClick={()=>{setModel(item.id);setMenu(false);if(document.activeElement!==input.current)modelBtn.current?.focus();if(live)setNotice(zh?'新模式下条生效':'Applies to your next message')}}>
      <strong>{item.name} {model===item.id?'✓':''}</strong><em>{item.blurb[lang]}</em>
    </button>
  }
  const isBusy=!!live
  const labelNew=zh?'新聊天':'New chat'
  const modeLabel=modelName(model).replace(/^YesGPT[- ]/,'')
  const astra=model.startsWith('yes-')
  const effort=zh&&model==='yes-high'?'高':zh&&model==='yes-instant'?'即时':findModel(model)?.tag
  const buttonLabel=astra?'6.3 Astra '+effort:modeLabel
  const hideSide=small&&sidebar
  const mod=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl'
  const bindings=[
    [names.shortcuts,mod+' + /'],[labelNew,mod+' + Shift + O'],
    [zh?'搜索聊天':'Search chats',mod+' + K'],
    [zh?'切换侧栏':'Toggle sidebar',mod+' + Shift + S'],
    [zh?'聚焦输入框':'Focus message box','Shift + Esc'],
    [zh?'选择推理强度':'Choose effort','Ctrl + Shift + M'],
    [mic,'Ctrl + Shift + D'],
    [tempLabel+' · YesGPT',mod+' + Shift + Y'],
    [zh?'换行':'New line',ios?'Return':'Shift + Enter'],
    [zh?'快捷命令':'Commands','/']
  ]
  const filteredBindings=bindings.filter(row=>row.join(' ').toLowerCase().includes(shortcutFilter.trim().toLowerCase()))
  const searchButton=<button className="icon-btn search-trigger" data-tip={names.search} data-keys={mod+' K'} aria-label={names.search} onClick={()=>{setMenu(false);setQuery('');setPanel('search')}}>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/></svg>
  </button>
  function toggleTemporary(){
    if(temporary)select(regular.id)
    else newChat(true)
  }
  function unavailable(name:string){
    setMenu(false)
    setNotice(zh?name+'目前不可用，未来也不会可用。':name+' is unavailable now and will remain unavailable.')
  }
  const choices=typing&&!draft.literal&&!dismissed&&!menu&&!panel&&!hideSide?suggestions(draft.text):[]
  const index=Math.min(highlight,choices.length-1)
  const showCommands=index>=0
  useLayoutEffect(()=>{
    if(showCommands)document.getElementById('cmd-'+index)?.scrollIntoView({block:'nearest'})
  },[index,showCommands,draft.text])
  useEffect(()=>{
    function handleShortcut(event:KeyboardEvent){
      if(!ready||event.isComposing||event.keyCode===229||event.defaultPrevented||event.altKey||panel)return
      const key=event.key.toLowerCase()
      const modKey=event.metaKey!==event.ctrlKey
      const slash=key==='/'||(key==='?'&&event.code==='Slash')
      const action=modKey?(slash?'help':event.shiftKey?key:key==='k'?'search':'')
        :event.shiftKey&&key==='escape'?'focus':''
      if(action&&['help','o','search','s','m','d','y','focus'].includes(action)){
        if((action==='d'||action==='m')&&!event.ctrlKey)return
        if(hideSide&&action!=='s'&&action!=='search')return
        event.preventDefault()
        if(event.repeat)return
        if(action!=='m')setMenu(false)
        switch(action){
          case 'help': setPanel('shortcuts'); break
          case 'o': newChat(); break
          case 'y': toggleTemporary(); break
          case 'd': unavailable(mic); break
          case 'focus': input.current?.focus(); break
          case 's': toggleSide(!sidebar); break
          case 'search':
            if(!hideSide)input.current?.focus({preventScroll:true})
            setQuery('')
            setPanel('search')
            break
          case 'm':
            setMenu(!menu)
            requestAnimationFrame(()=>menu?input.current?.focus():document.querySelector<HTMLInputElement>('#models input')?.focus({preventScroll:true}))
            break
        }
        return
      }
      if(event.key!=='/'||event.isComposing||event.ctrlKey||event.metaKey||event.altKey||event.defaultPrevented||panel||hideSide)return
      if((event.target as HTMLElement).closest('input,textarea,[contenteditable]'))return
      if(!input.current||draft.text)return
      event.preventDefault()
      setMenu(false)
      input.current.focus()
      changeText('/')
    }
    document.addEventListener('keydown',handleShortcut)
    return ()=>document.removeEventListener('keydown',handleShortcut)
  })
  function changeText(value:string,start=value.length,end=start){
    // Native dialogs can restore the editor's focus during React's unmount.
    if(document.activeElement===input.current)setTyping(true)
    setMenu(false)
    dismiss(false)
    setHighlight(0)
    setDraft(value,start,end)
  }
  function submit(text=draft.text){
    setMenu(false)
    const cmd=dismissed||draft.literal?undefined:parseCommand(text)
    if(!cmd){void send(text);return}
    if(cmd.prompt&&run.current)return
    if(cmd.model)setModel(cmd.model)
    if(cmd.fast!==undefined)setFast(cmd.fast)
    if(cmd.prompt){void send(cmd.prompt,false,cmd.model,cmd.fast);return}
    changeText('')
    if(cmd.action==='new'||cmd.action==='temp'){
      newChat(cmd.action==='temp',cmd.privateText)
    }else if(cmd.action==='skip'){
      if(current&&run.current?.skip)run.current.skip()
      else setNotice(zh?'当前没有等待中的思考':'Nothing to skip')
    }else if(cmd.action==='stop'){
      if(current&&run.current)finish(run.current,true)
      else setNotice(zh?'当前没有正在生成的回复':'Nothing to stop')
    }else setNotice([cmd.model&&modelName(cmd.model),cmd.fast===undefined?'':cmd.fast?'Fast':zh?'标准速度':'Standard'].filter(Boolean).join(' · '))
    requestAnimationFrame(()=>input.current?.focus())
  }
  function acceptCounter(){
    if(!counter)return
    changeText(counter)
    input.current?.focus({preventScroll:true})
  }
  // Some virtual keyboards send only beforeinput for a space.
  useEffect(()=>{
    const area=input.current
    if(!counter||!area)return
    function space(e:InputEvent){
      if(!e.isComposing&&e.cancelable&&e.inputType==='insertText'&&e.data===' '&&!area?.value){
        e.preventDefault()
        acceptCounter()
      }
    }
    area.addEventListener('beforeinput',space)
    return ()=>area.removeEventListener('beforeinput',space)
  },[counter,id])
  function commandKey(e:React.KeyboardEvent<HTMLTextAreaElement>){
    if(e.nativeEvent.isComposing||e.keyCode===229||e.shiftKey||e.altKey||e.metaKey||e.ctrlKey)return
    // Let the textarea insert a native newline, including over slash suggestions.
    if(ios&&e.key==='Enter')return
    if(counter&&e.key===' '){
      e.preventDefault()
      acceptCounter()
      return
    }
    if(showCommands){
      if(e.key==='Escape'){e.preventDefault();dismiss(true);return}
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault()
        setHighlight((index+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length)
        return
      }
      if(e.key==='Tab'||e.key==='Enter'){
        e.preventDefault()
        const value='/'+choices[index][0]
        if(e.key==='Tab')changeText(value+' ')
        else submit(value)
        return
      }
    }
    if(e.key==='Escape'&&wideEditor&&!menu){e.preventDefault();setWideEditor(false);return}
    if(e.key==='Enter'){e.preventDefault();submit()}
  }
  const items=messages.filter(m=>!current||m.id!==current.old?.id)
  if(current&&!items.some(m=>m.id===current.user.id))items.push(current.user)
  const info=temporary?(zh?'仅在本次对话中可见 · 切换或刷新即清除':'Only here · Cleared on switch or reload'):
    memory?(zh?'无法保存 · 仅本页可用，请及时导出':'Memory only · Export before closing'):
    warning?(zh?'部分旧记录无法读取，原件已保留':'Some older data could not be read. Original retained.'):
    (zh?'戏仿聊天 · 历史保存在此浏览器':'Parody · Chats stay in this browser')
  function historyRow(c:Chat){
    return <div key={c.id} className={'chat-item'+(c.id===id?' active':'')}>
      <button className="chat-item-main" onClick={()=>select(c.id)}>{live?.chat.id===c.id?'● ':''}{title(c)}</button>
      <button className="more icon-btn" aria-label={names.more+' '+title(c)} onClick={()=>{setChosen(c);setPanel('more')}}>•••</button>
    </div>
  }
  const pinned=list.filter(c=>pins.includes(c.id))
  const recent=list.filter(c=>!pins.includes(c.id))
  const expandLabel=wideEditor?(zh?'折叠':'Collapse'):(zh?'展开':'Expand')
  const themeButton=<button className="icon-btn theme-toggle" onClick={()=>{setAutoTheme(false);setTheme(theme==='dark'?'light':'dark')}} aria-label={zh?'切换明暗主题':'Toggle theme'}>{theme==='dark'?<SunIcon/>:<MoonIcon/>}</button>
  return <div className={'app'+(sidebar?' sidebar-open':'')}>
    <aside className="sidebar" inert={!sidebar} aria-label={zh?'聊天历史':'Chat history'}>
      <div className="sidebar-top">
        <button className="brand" aria-label={names.about} onClick={()=>setPanel('about')}>
          YesGPT <ChevronIcon/>
        </button>
        {searchButton}
        <button ref={closeSide} data-tip={zh?'收起侧栏':'Close sidebar'} data-keys={mod+' Shift S'} className="icon-btn" onClick={()=>toggleSide(false)} aria-label={zh?'收起侧栏':'Close sidebar'}><PanelIcon/></button>
      </div>
      <div className="nav">
        <button className="new-chat" aria-current={home&&!temporary?'page':undefined} data-tip={labelNew} data-keys={mod+' Shift O'} onClick={()=>newChat()}><EditIcon/>{labelNew}</button>
      </div>
      <div className="chat-list">
        {!!pinned.length&&<><div className="sidebar-label">{zh?'置顶':'Pinned'}</div>{pinned.map(historyRow)}</>}
        {!!recent.length&&<><div className="sidebar-label">{zh?'最近':'Recents'}</div>{recent.map(historyRow)}</>}
      </div>
      <div className="sidebar-foot">
        <button className="ghost settings" onClick={()=>setPanel('about')}><Mark size={28}/>{names.about}</button>
        <a className="ghost source" href="https://github.com/J1mmyHuang/yesgpt" target="_blank" rel="noreferrer"
          aria-label={zh?'源码':'Source'} data-tip="GitHub">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/></svg>
        </a>
      </div>
    </aside>
    {hideSide&&<button className="scrim" tabIndex={-1} onClick={()=>toggleSide(false)} aria-label={zh?'关闭侧栏':'Dismiss sidebar'}/>}
    {!sidebar&&!small&&<nav className="rail" aria-label={zh?'快捷导航':'Navigation'}>
      <button className="icon-btn" data-tip={zh?'展开侧栏':'Open sidebar'} data-keys={mod+' Shift S'} aria-label={zh?'展开侧栏':'Open sidebar'} onClick={()=>toggleSide(true)}><PanelIcon/></button>
      <button className="icon-btn" data-tip={labelNew} data-keys={mod+' Shift O'} aria-label={labelNew} onClick={()=>newChat()}><EditIcon/></button>
      {searchButton}
      <button className="icon-btn" aria-label={names.about} onClick={()=>setPanel('about')}><Mark size={26}/></button>
    </nav>}
    <main className={'main'+(home?' home':'')+(temporary?' temporary':'')+(wideEditor?' writing':'')} inert={hideSide}>
      <header className="topbar">
        <div className="topbar-left">
          {!sidebar&&small&&<button className="icon-btn" ref={openSide} aria-label={zh?'展开侧栏':'Open sidebar'} onClick={()=>toggleSide(true)}><PanelIcon/></button>}
          {small&&<span className="model-name">YesGPT</span>}
        </div>
        <div className="bar-actions">
          {!temporary&&(small||!home)&&<button className="icon-btn new-regular" onClick={()=>newChat()} data-tip={labelNew} data-keys={mod+' Shift O'} aria-label={labelNew}><EditIcon/></button>}
          {(temporary||small)&&themeButton}
          <button className={temporary?'end-temp':'icon-btn temp'} data-tip={tempLabel} data-keys={mod+' Shift Y'}
            aria-label={tempLabel} aria-keyshortcuts="Control+Shift+Y Meta+Shift+Y" onClick={toggleTemporary}>
            <PrivateIcon/>{temporary&&(zh?'结束':'End')}
          </button>
        </div>
      </header>
      {!ready&&<p role="status">{zh?'读取聊天中…':'Loading chats…'}</p>}
      {ready&&<>
      <div className="thread" ref={thread} onScroll={e=>{
        const t=e.currentTarget
        follow.current=t.scrollHeight-t.scrollTop-t.clientHeight<64
        setAway(!follow.current)
      }}>
        <div className="messages" role="log" aria-live="off" aria-label={zh?'对话':'Conversation'}>
          {items.map((m,i)=>{
            const last=i===items.length-1
            const human=m.role==='user'
            const group=items.slice(Math.max(0,i-3),i+1)
            const card=group.slice(group.length===4&&group[0].role==='user'&&group[1].role==='assistant'&&!group.some(x=>x.sensitive||x.stopped)?0:-2)
            return <article key={m.id} className={'msg '+m.role}>
              <div className="bubble">
                {!human&&m.thinking&&!m.stopped&&!!m.thinkSeconds&&<ThinkingBlock lang={lang} text={m.thinking} seconds={m.thinkSeconds}/>}
                <Body message={m}/>
                {!human&&m.stopped&&<small>{zh?'已停止':'Stopped'}</small>}
                {!human&&<div className="actions">
                  <button aria-label={zh?'复制':'Copy'} data-tip={copied===m.id?(zh?'已复制':'Copied'):(zh?'复制':'Copy')} onClick={()=>copy(m)}>{copied===m.id?<span aria-hidden="true">✓</span>:<CopyIcon/>}</button>
                  {!m.sensitive&&<>
                    <button data-tip={zh?'喜欢':'Like'} aria-label={zh?'喜欢':'Like'} onClick={()=>setNotice(zh?'这条好评我也同意。':'I agree with this rating.')}><UpIcon/></button>
                    <button data-tip={zh?'不喜欢':'Dislike'} aria-label={zh?'不喜欢':'Dislike'} onClick={()=>setNotice(thumbsDownMessage(lang))}><DownIcon/></button>
                    {last&&items[i-1]?.role==='user'&&<button disabled={isBusy} data-tip={zh?'重新生成':'Regenerate'} aria-label={zh?'重新生成':'Regenerate'} onClick={()=>send(items[i-1].content,true)}><RegenIcon/></button>}
                    {!temporary&&!m.stopped&&card.length>=2&&!card.some(x=>x.sensitive||x.stopped)&&<button className="share" data-tip={names.card} aria-label={names.card} onClick={()=>{setShare(card);setPanel('card')}}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 15V3m-5 5 5-5 5 5M5 12H3v8h18v-8h-2"/></svg></button>}
                  </>}
                  {m.model&&<small>{modelName(m.model).replace('YesGPT','').trim()}</small>}
                </div>}
                {human&&!m.sensitive&&<div className="prompt-tools">
                  <button type="button" data-tip={zh?'复制':'Copy'} aria-label={zh?'复制问题':'Copy prompt'} onClick={()=>copy(m)}>{copied===m.id?'✓':<CopyIcon/>}</button>
                  {!draft.text&&!isBusy&&<button type="button" data-tip={zh?'重新编辑':'Edit as new prompt'} aria-label={zh?'重新编辑':'Edit as new prompt'} onClick={()=>{
                    // An earlier message can contain a slash command sent as plain text.
                    setDraft(m.content,m.content.length,m.content.length,m.content.startsWith('/'))
                    input.current?.focus()
                  }}><EditIcon/></button>}
                </div>}
                {human&&last&&!isBusy&&<button className="ghost" onClick={()=>send(m.content,true)}>{zh?'继续回复':'Resume reply'}</button>}
              </div>
            </article>
          })}
          {current&&<article className="msg assistant live"><div className="bubble">
            {!current.partial?<LiveThought model={current.model} name={modelName(current.model)} zh={zh} text={current.thinking}
              started={current.started} duration={current.duration} skip={()=>run.current?.skip?.()}/>:<Markdown text={current.partial}/>}
          </div></article>}
        </div>
      </div>
      <footer ref={footer} className="composer-wrap">
        {away&&!home&&<button className="jump" onClick={bottom} aria-label={zh?'回到底部':'Jump to bottom'}>↓</button>}
        {home&&temporary&&<div className="private-mark"><PrivateIcon/></div>}
        {home&&<h1>{active.temporary?(zh?'临时聊天':'Temporary chat'):(zh?'今天想让我赞同什么？':'What can I agree with today?')}</h1>}
        {home&&temporary&&<p className="private-hint">{zh?'这次点头只算当场有效。切换聊天或刷新后，消息和草稿都会消失。':'This nod stays between us. Switching chats or reloading clears the messages and draft.'}</p>}
        {live&&!current&&<button className="background-job ghost" onClick={()=>select(live.chat.id)}>{zh?'另一条聊天正在生成，点击返回':'Generating in another chat · Return'}</button>}
        <form className="composer" onSubmit={e=>{e.preventDefault();submit()}}>
          <textarea key={temporary?.id??'regular'} autoComplete="off" ref={input} rows={1} aria-label={zh?'发送消息':'Message YesGPT'} placeholder={counter?'':zh?'询问 YesGPT':'Ask YesGPT'}
            enterKeyHint={ios?'enter':undefined} aria-describedby={counter?'inline-suggestion':undefined}
            aria-keyshortcuts="/" aria-autocomplete="list" aria-controls={showCommands?'commands':undefined}
            aria-activedescendant={showCommands?'cmd-'+index:undefined}
            onFocus={()=>setTyping(true)} onBlur={()=>setTyping(false)}
            value={draft.text} onChange={e=>changeText(e.target.value,e.target.selectionStart,e.target.selectionEnd)}
            onSelect={e=>{const t=e.currentTarget;if(t.value===draft.text&&(t.selectionStart!==draft.start||t.selectionEnd!==draft.end))setDraft(t.value,t.selectionStart,t.selectionEnd)}}
            onKeyDown={commandKey}/>
          {counter&&<div id="inline-suggestion" className="inline-suggestion">
            <span>{counter}</span>
            <button type="button" onMouseDown={e=>e.preventDefault()} onClick={acceptCounter}
              aria-label={zh?'按空格填入候选':'Press Space to accept suggestion'}><kbd>{zh?'空格':'Space'}</kbd></button>
          </div>}
          {showCommands&&<Picker anchor={input} slash label={zh?'快捷命令':'Commands'}>
            {choices.map(([key,cn,en],j)=><button key={key} id={'cmd-'+j} type="button" role="option"
              aria-selected={index===j} tabIndex={-1} onMouseDown={e=>e.preventDefault()}
              onClick={()=>submit('/'+key)}><strong>/{key}</strong><span>{zh?cn:en}</span></button>)}
          </Picker>}
          <button type="button" className="icon-btn expand-editor" aria-label={expandLabel} data-tip={expandLabel} aria-pressed={wideEditor}
            onMouseDown={e=>e.preventDefault()} onClick={()=>{setMenu(false);setWideEditor(v=>!v);input.current?.focus({preventScroll:true})}}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={wideEditor?'M14 4v6h6M4 14h6v6M14 10l6-6M4 20l6-6':'M14 4h6v6M4 14v6h6M20 4l-6 6M4 20l6-6'}/>
            </svg>
          </button>
          <button type="button" className="icon-btn ideas" aria-label={zh?'加不了啥':'Nothing to add'}
            data-tip={zh?'加不了啥':'Nothing to add'} onClick={()=>{
              setMenu(false)
              setNotice(zh?'加不了啥，你去睡一觉，脑子自己想吧。':'Nothing to add. Take a nap and let your brain handle it.')
            }}><PlusIcon/></button>
          <div className="model-wrap" onMouseDown={e=>{if(document.activeElement===input.current&&small)e.preventDefault()}} onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))setMenu(false)}}>
            <button type="button" className="model-btn" aria-keyshortcuts="Control+Shift+M" data-tip={zh?'选择推理强度':'Choose effort'} data-keys="Ctrl Shift M" aria-label={(zh?'选择模型，':'Choose model, ')+buttonLabel+(fast?', Fast':'')} aria-controls={menu?'models':undefined} ref={modelBtn} onClick={()=>setMenu(!menu)} aria-expanded={menu}>
              {fast&&<Bolt/>}{menu&&<span className="choose-effort">{zh?'选择推理强度':'Choose effort'}</span>}<span className="model-tag">{astra?<>6.3 Astra <span className={model==='yes-pro'?'pro-label':''}>{effort}</span></>:modeLabel}</span>
            </button>
            {menu&&<Picker anchor={modelBtn} label={zh?'选择模型':'Choose model'}>
              <ModelSlider lang={lang} model={model} fast={fast} busy={isBusy} lastAstra={lastAstra.current}
                choose={setModel} toggle={()=>setFast(v=>!v)}>
                {MODELS.filter(m=>m.id.startsWith('yesgpt-')).map(option)}
              </ModelSlider>
            </Picker>}
          </div>
          <button type="button" className="icon-btn dictation" data-tip={mic} data-keys="Ctrl Shift D" aria-label={mic}
            aria-keyshortcuts="Control+Shift+D" onClick={()=>unavailable(mic)}><MicIcon/></button>
          {current?<button type="button" className="send stop" aria-label={zh?'停止':'Stop'} onClick={()=>{if(run.current)finish(run.current,true)}}><StopIcon/></button>:
          draft.text.trim()?<button type="submit" className="send" aria-label={zh?'发送':'Send'} disabled={isBusy}><SendIcon/></button>:
          <button type="button" className="send voice" data-tip={voice} aria-label={voice} onClick={()=>unavailable(voice)}><VoiceIcon/></button>}
        </form>
        {home&&!temporary&&!draft.text&&!isBusy&&<div className="chips">
          {ideas.map(({topic,icon,line})=><button key={topic} className="chip" onClick={()=>send(line[lang])}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
              <path d={icon}/>
            </svg>{line[lang]}
          </button>)}
        </div>}
      </footer>
      <button className={'disclaimer'+(memory||warning?' warn':'')} onClick={()=>setPanel('about')}>{info}</button>
      </>}
    </main>
    <div className="sr" role="status" aria-live="polite" aria-atomic="true">{announce}</div>
    {undo&&<div className="toast" role="status">{zh?'已删除聊天':'Chat deleted'} <button onClick={restore}>{zh?'撤销':'Undo'}</button></div>}
    <Tooltip/>
    {notice&&<div className="toast" role="status">{notice}</div>}
    {panel&&<Dialog key={panel} title={names[panel]} zh={zh} close={close}>
      {panel==='search'&&<>
        <label className="search"><input type="search" aria-label={names.search} placeholder={zh?'搜索标题和消息…':'Search titles and messages…'} value={query}
          onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{
            if(e.nativeEvent.isComposing||e.keyCode===229)return
            if(e.key==='Enter'&&visible.length){e.preventDefault();select(visible[0].id)}
            if(e.key==='ArrowDown'){e.preventDefault();document.querySelector<HTMLButtonElement>('.search-results button')?.focus()}
          }}/></label>
        <div className="search-results" onKeyDown={e=>{
          const button=e.target as HTMLButtonElement
          if(e.key==='ArrowDown'){e.preventDefault();(button.nextElementSibling as HTMLElement)?.focus()}
          if(e.key==='ArrowUp'){e.preventDefault();((button.previousElementSibling??document.querySelector('.search input')) as HTMLElement)?.focus()}
        }}>
          {visible.map(c=><button className="row" key={c.id} onClick={()=>select(c.id)}>{title(c)}</button>)}
          {!visible.length&&<div className="zero">{zh?'没有匹配聊天':'No chats found'} {query&&<button className="ghost" onClick={()=>setQuery('')}>{zh?'清空搜索':'Clear search'}</button>}</div>}
        </div>
      </>}
      {panel==='ideas'&&<>
        {IDEAS.flatMap(idea=>idea.sides).map(line=>line[lang]).map(line=><button className="row" key={line} onClick={()=>{
          const text=draft.text
          const next=text.slice(0,draft.start)+line+text.slice(draft.end)
          const caret=draft.start+line.length
          changeText(next,caret)
          close()
          requestAnimationFrame(()=>{input.current?.focus();input.current?.setSelectionRange(caret,caret)})
        }}>{line}</button>)}
        <button className="row" onClick={()=>setPanel('shortcuts')}>{names.shortcuts} · {mod} /</button>
      </>}
      {panel==='more'&&chosen&&<>
        <p>{title(chosen)}</p>
        {!!chosen.messages.length&&<button className="row pin" onClick={()=>{
          updatePins(pins.includes(chosen.id)?pins.filter(id=>id!==chosen.id):[chosen.id,...pins])
          close()
        }}>{pins.includes(chosen.id)?(zh?'取消置顶':'Unpin chat'):(zh?'置顶聊天':'Pin chat')}</button>}
        <button className="row delete" onClick={()=>remove(chosen)}>{zh?'删除聊天':'Delete chat'}</button>
      </>}
      {panel==='copy'&&<textarea readOnly rows={8} value={copyText} onFocus={e=>e.target.select()} aria-label={names.copy}/>}
      {panel==='card'&&<Card items={share} zh={zh}/>}
      {panel==='shortcuts'&&<>
        <label className="search"><input type="search" aria-label={names.shortcuts} placeholder={zh?'搜索快捷键':'Search shortcuts'} value={shortcutFilter} onChange={e=>setShortcutFilter(e.target.value)}/></label>
        {!filteredBindings.length&&<p>{zh?'没有匹配的快捷键':'No matching shortcuts'}</p>}
        <dl className="shortcuts">
        {filteredBindings.map(([label,combo])=><div key={combo}><dt>{label}</dt><dd><kbd>{combo}</kbd></dd></div>)}
      </dl></>}
      {panel==='about'&&<>
        <h3>{zh?'外观':'Appearance'}</h3>
        <div className="modes" role="group" aria-label={zh?'颜色模式':'Color mode'}>
          {(['system','light','dark'] as const).map((t,i)=><button key={t} aria-pressed={autoTheme?t==='system':theme===t}
            onClick={()=>{setAutoTheme(t==='system');if(t!=='system')setTheme(t)}}>{(zh?['跟随系统','浅色','深色']:['System','Light','Dark'])[i]}</button>)}
        </div>
        <label className="paper-mode"><input type="checkbox" checked={paper} onChange={e=>setPaper(e.target.checked)}/>{zh?'暖色背景':'Warm background'}</label>
        <fieldset className="palette">
          <legend>{zh?'主题色':'Accent color'} · {accent[lang]}</legend>
          <div>{accents.map(a=>
            <label key={a.id} data-accent={a.id} title={a[lang]}>
              <input type="radio" name="accent" value={a.id} aria-label={a[lang]}
                checked={a.id===accent.id} onChange={()=>{setAccent(a);save('accent',a.id)}}/>
              <span aria-hidden="true">{a.id===accent.id?'✓':''}</span>
            </label>
          )}</div>
        </fieldset>
        <h3>{zh?'聊天与隐私':'Chats and privacy'}</h3>
        <p>{zh?'YesGPT 是一款戏仿聊天网页。回复由本地规则生成。聊天保存在当前浏览器，临时聊天和草稿只留在本次对话中，结束、切换聊天、刷新或离开网页都会清除。':'YesGPT is a parody. Replies use local rules. Chats stay in this browser. Temporary messages and drafts disappear when you end the chat, switch conversations, reload or leave the page.'}</p>
        {warning&&<p>{zh?'部分旧数据无法读取。清空前请备份原始数据。':'Some old data could not be read. Back up the original before clearing.'}</p>}
        <button className="row" onClick={()=>{const next=zh?'en':'zh';save('lang',next);setLang(next)}}>{zh?'语言 · English':'Language · 简体中文'}</button>
        <button className="row" onClick={()=>setPanel('shortcuts')}>{names.shortcuts} · {mod} /</button>
        <button className="row" onClick={()=>setPanel('ideas')}>{names.ideas}</button>
        <button className="row" onClick={()=>setPanel('export')}>{names.export}</button>
        <button className="row delete" onClick={()=>setPanel('clear')}>{zh?'清空聊天':'Clear chats'}</button>
        <p><a href="https://www.daniellitt.com/research-preview/" target="_blank" rel="noreferrer">Daniel Litt · Claudn’t</a> · <a href="https://news.ycombinator.com/item?id=50972693" target="_blank" rel="noreferrer">Hacker News</a></p>
        <a href="https://github.com/J1mmyHuang/yesgpt" target="_blank" rel="noreferrer">AGPL-3.0 · {zh?'源代码':'Source code'}</a>
      </>}
      {panel==='clear'&&<>
        <p>{zh?'永久删除已保存的聊天、本页草稿和临时聊天。此操作无法撤销。':'Permanently delete saved chats, drafts and temporary chats in this tab. This cannot be undone.'}</p>
        <button className="row" onClick={close}>{zh?'取消':'Cancel'}</button>
        <button className="row delete confirm" onClick={clear}>{zh?'确认清空':'Delete permanently'}</button>
      </>}
      {panel==='export'&&<>
        <p>{zh?'导出以下聊天的完整内容，含个人输入。请妥善保存文件。':'This file contains the full chats listed below. Keep it private.'}</p>
        <ul>{saved.map(c=><li key={c.id}>{title(c)}</li>)}</ul>
        <button disabled={!saved.length} className="solid" onClick={()=>download(saved)}>{zh?'保存 JSON':'Save JSON'}</button>
      </>}
    </Dialog>}
  </div>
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

function PrivateIcon(){
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5.5 10 7 4.8Q7.3 3.6 9 4l3 .5 3-.5q1.7-.4 2 0.8l1.5 5.2M2 11q10-3.5 20 0M10 16.5q2-2 4 0"/>
    <circle cx="6.5" cy="17" r="3.5"/><circle cx="17.5" cy="17" r="3.5"/>
  </svg>
}
function MicIcon(){
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <rect x="8" y="2" width="8" height="13" rx="4"/><path d="M4.5 11a7.5 7.5 0 0 0 15 0M12 18.5V22"/>
  </svg>
}
function VoiceIcon(){
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <path d="M3 10v4m4.5-9v14M12 2v20m4.5-15v10M21 10v4"/>
  </svg>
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
