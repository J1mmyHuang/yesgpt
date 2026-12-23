import { repairParagraphs } from './engine/context'
import { support } from './engine/safety'
import { MODELS, findModel } from './engine/library'
import type { Chat, ChatMessage, ModelId, Theme } from './types'

export const uid = () => crypto.randomUUID?.() ?? Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
export const pref = (key:string) => {
  try { return localStorage.getItem('yesgpt-'+key) } catch { return null }
}
export function save(key:string,value:string){
  try { localStorage.setItem('yesgpt-'+key,value) } catch { /* Preferences can stay in React state. */ }
}
export function loadModel():ModelId {
  return findModel(pref('model'))?.id ?? MODELS[0].id
}
export function loadTheme():Theme {
  const v=pref('theme')
  return v==='dark'||v==='light'?v:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'
}

type Meta=Omit<Chat,'messages'> & {deleted?:boolean}
type Row=ChatMessage & {chatId:string}
const legacy='yesgpt-chats'
let db: IDBDatabase | undefined
let channel: BroadcastChannel | undefined
let memory=false
let warning=false
const listeners = new Set<()=>void>()
let snapshot={chats:[] as Chat[],ready:false,memory,warning}
function show(chats:Chat[]){
  snapshot={chats:chats.sort((a,b)=>b.updatedAt-a.updatedAt),ready:true,memory,warning}
  listeners.forEach(fn=>fn())
}
export const getSnapshot=()=>snapshot
export const subscribe=(fn:()=>void)=>{ listeners.add(fn);return ()=>{listeners.delete(fn)} }

function order(rows:ChatMessage[]){
  const replies=new Map<string,ChatMessage[]>()
  const ids=new Set(rows.filter(m=>m.role==='user').map(m=>m.id))
  const top:ChatMessage[]=[]
  for (const m of rows.sort((a,b)=>a.createdAt-b.createdAt||a.id.localeCompare(b.id))){
    if(m.replyTo && ids.has(m.replyTo)) replies.set(m.replyTo,[...(replies.get(m.replyTo)??[]),m])
    else top.push(m)
  }
  return top.flatMap(m=>[m,...(replies.get(m.id)??[])])
}

function readLegacy(){
  const chats:Chat[]=[]
  try{
    const data:unknown=JSON.parse(localStorage.getItem(legacy)??'[]')
    if(!Array.isArray(data)) throw Error()
    for(const old of data){
      if(!old||typeof old.id!=='string'||typeof old.title!=='string'||!Array.isArray(old.messages)||
         old.messages.some((m:ChatMessage)=>!m||typeof m.id!=='string'||typeof m.content!=='string'||!['user','assistant'].includes(m.role))){
        warning=true
        continue
      }
      if(old.temporary||!old.messages.length) continue
      let last:ChatMessage|undefined
      for(const m of old.messages as ChatMessage[]){
        if(m.role==='user'){
          last=m
          if(support(m.content,'en')) m.sensitive=true
          if(m.sensitive && m===old.messages[0] && old.title===Array.from(m.content).slice(0,36).join(''))
            old.title=/[\u3400-\u9fff]/.test(m.content)?'私人对话':'Private chat'
        }else{
          m.replyTo=last?.id
          m.content=repairParagraphs(m.content)
          if(last?.sensitive){
            m.sensitive=true
            m.content=support(last.content,/[\u3400-\u9fff]/.test(last.content)?'zh':'en')??m.content
            m.thinking=''
          }
        }
      }
      chats.push({...old,temporary:false})
    }
  }catch { warning=true }
  return chats
}
const complete=(tx:IDBTransaction)=>new Promise<void>((resolve,reject)=>{
  tx.oncomplete=()=>resolve()
  tx.onabort=()=>reject(tx.error)
})
async function refresh(){
  if(!db||memory) return
  const tx=db.transaction(['chats','messages'])
  const meta=tx.objectStore('chats').getAll()
  const messages=tx.objectStore('messages').getAll()
  await complete(tx)
  const groups=new Map<string,ChatMessage[]>()
  for(const {chatId,...msg} of messages.result as Row[]){
    if(!groups.has(chatId))groups.set(chatId,[])
    groups.get(chatId)!.push(msg)
  }
  show((meta.result as Meta[]).filter(c=>!c.deleted&&!c.temporary).map(c=>({...c,messages:order(groups.get(c.id)??[])})))
}
let queue=Promise.resolve()
function enqueue(fn:()=>Promise<void>){
  queue=queue.then(fn).catch(()=>{memory=true;show([...snapshot.chats])})
  return queue
}
function notify(){
  try{ channel?.postMessage('sync') }catch{ /* focus also refreshes */ }
  save('revision',uid())
}
function sync(){void enqueue(refresh)}
async function start(){
  const old=readLegacy()
  try{
    db=await new Promise<IDBDatabase>((resolve,reject)=>{
      const open=indexedDB.open('yesgpt-history',1)
      open.onupgradeneeded=()=>{
        open.result.createObjectStore('chats',{keyPath:'id'})
        open.result.createObjectStore('messages',{keyPath:['chatId','id']}).createIndex('chat','chatId')
        open.result.createObjectStore('flags')
      }
      open.onerror=open.onblocked=()=>reject(Error())
      open.onsuccess=()=>resolve(open.result)
    })
    const tx=db.transaction(['flags','chats','messages'],'readwrite')
    const flags=tx.objectStore('flags')
    const migrated=flags.get('legacy')
    migrated.onsuccess=()=>{
      if(migrated.result) return
      for(const {messages,...meta} of old){
        tx.objectStore('chats').put(meta)
        for(const m of messages)tx.objectStore('messages').put({...m,chatId:meta.id})
      }
      flags.put(true,'legacy')
    }
    await complete(tx)
    if(!warning) try{localStorage.removeItem(legacy)}catch{warning=true}
    try{channel=new BroadcastChannel('yesgpt-sync');channel.onmessage=sync}catch{ /* storage event fallback */ }
    window.addEventListener('storage',e=>{if(!channel && e.key==='yesgpt-revision')sync()})
    window.addEventListener('focus',sync)
    await refresh()
  }catch{memory=true;show(old)}
}
void enqueue(start)

// Only write the changed messages. An absent, deleted conversation cannot be
// recreated by a tab finishing a reply after another tab removed it.
export function persist(chat:Chat,delta:ChatMessage[],action:'write'|'remove'|'restore'='write'){
  if(chat.temporary)return
  return enqueue(async()=>{
    const {messages,...meta}=chat
    const remove=action==='remove'
    const restore=action==='restore'
    const rows=restore?messages:delta
    const fallback=()=>{
      const base=snapshot.chats.find(c=>c.id===chat.id)
      const merged=new Map((base?.messages??messages).map(m=>[m.id,m]))
      rows.forEach(m=>merged.set(m.id,m))
      const others=snapshot.chats.filter(c=>c.id!==chat.id)
      show(remove?others:[...others,{...meta,messages:order([...merged.values()])}])
    }
    if(!db||memory){fallback();return}
    try{
      const tx=db.transaction(['chats','messages'],'readwrite')
      const chats=tx.objectStore('chats'),items=tx.objectStore('messages')
      const prior=chats.get(chat.id)
      prior.onsuccess=()=>{
        if(remove){
          chats.put({id:chat.id,deleted:true})
          const keys=items.index('chat').getAllKeys(chat.id)
          keys.onsuccess=()=>keys.result.forEach(key=>items.delete(key))
        }else if(!prior.result?.deleted||restore){
          chats.put({...meta,updatedAt:Math.max(meta.updatedAt,prior.result?.updatedAt??0)})
          for(const row of rows)items.put({...row,chatId:chat.id})
        }
      }
      await complete(tx)
      notify()
      await refresh()
    }catch{memory=true;fallback()}
  })
}

export function clearSaved(){
  return enqueue(async()=>{
    if(db&&!memory){
      const tx=db.transaction(['chats','messages'],'readwrite')
      const table=tx.objectStore('chats')
      const keys=table.getAllKeys()
      keys.onsuccess=()=>keys.result.forEach(id=>table.put({id,deleted:true}))
      tx.objectStore('messages').clear()
      await complete(tx)
      notify()
    }
    show([])
  })
}
