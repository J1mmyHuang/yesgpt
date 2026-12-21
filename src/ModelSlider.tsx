import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import type {CSSProperties,PointerEvent,ReactNode} from 'react'
import type {Lang,ModelId} from './types'
import {MODELS} from './engine/library'

const levels=[
  {en:'Instant',zh:'即时',model:'yes-instant'},
  {en:'Low',zh:'低',model:null},
  {en:'Medium',zh:'中',model:null},
  {en:'High',zh:'高',model:'yes-high'},
  {en:'xHigh',zh:'极高',model:null},
  {en:'Max',zh:'最高',model:null},
  {en:'Pro',zh:'Pro',model:'yes-pro'},
] as const
const last=levels.length-1
// The range exposes only real values to screen readers and native steppers.
// The rail handles the seven visual targets separately for direct manipulation.
const stops=levels.flatMap((level,i)=>level.model?[i]:[])

// Stable positions and phases keep the particles in place across chat renders.
const sparks=Array.from({length:22},(_,i)=>(
  <span key={i} style={{
    left:(4+i*4.2)+'%',top:(15+(i*47)%70)+'%',
    animationDelay:-(i*0.69)+'s',animationDuration:(2.4+(i%5)*0.46)+'s'
  }}/>
))

const burst=Array.from({length:16},(_,i)=>(
  <span key={i} style={{transform:'rotate('+(i*22.5+(i*7%11)-5)+'deg)'}}>
    <b style={{'--distance':(12+i*5%8)+'px','--lag':(i%3)*6+'ms'} as CSSProperties}/>
  </span>
))

export function Bolt(){
  return <svg className="bolt" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
    <path d="M14 2 4 14h7l-1 8 10-12h-7z"/>
  </svg>
}

const unavailable=['GPT-6.2 Sol','GPT-6.1 Terra','GPT-6 Luna']

const composingMessage=()=>document.activeElement?.tagName==='TEXTAREA'

function Families({zh,active,select,back,children}:{
  zh:boolean,active:string,select:(reset:boolean)=>void,back:()=>void,children:ReactNode
}){
  const [legacy,setLegacy]=useState(false)
  const [attempt,setAttempt]=useState(0)
  const trigger=useRef<HTMLButtonElement>(null)
  const heading=useRef<HTMLButtonElement>(null)
  useLayoutEffect(()=>{
    if(!composingMessage())heading.current?.focus({preventScroll:true})
  },[])
  const focusList=useRef(false)
  const leaveTimer=useRef<number|undefined>(undefined)
  function keepOpen(){window.clearTimeout(leaveTimer.current)}
  useEffect(()=>keepOpen,[])
  const data-tip=zh?'旧版模型':'Legacy models'
  useEffect(()=>{
    if(!attempt)return
    const id=setTimeout(()=>setAttempt(0),2400)
    return ()=>clearTimeout(id)
  },[attempt])
  function open(focus:boolean){
    keepOpen()
    setAttempt(0)
    setLegacy(true)
    if(focus&&!composingMessage())requestAnimationFrame(()=>{
      if(!composingMessage())document.querySelector<HTMLButtonElement>('#legacy .model-option')?.focus()
    })
  }
  function close(){
    keepOpen()
    focusList.current=!composingMessage()
    setLegacy(false)
  }
  useLayoutEffect(()=>{
    if(!legacy&&focusList.current){
      trigger.current?.focus()
      focusList.current=false
    }
  },[legacy])
  function leaveLegacy(){
    if(legacy)setLegacy(false)
  }
  return <div className="families" onKeyDown={e=>{
    if(e.shiftKey||e.altKey||e.ctrlKey||e.metaKey||e.nativeEvent.isComposing)return
    if(e.key==='ArrowLeft'||e.key==='Escape'){
      e.stopPropagation()
      e.preventDefault()
      if(legacy)close()
      else back()
    }
  }}>
    <div className="family-list" onPointerMove={e=>{
      if(!legacy||e.pointerType!=='mouse')return
      // A diagonal path to the side panel can cross several rows.
      keepOpen()
      if((e.target as Element).closest('button:not(.legacy-trigger)')){
        leaveTimer.current=window.setTimeout(leaveLegacy,280)
      }
    }}>
      <button type="button" className="models-back" ref={heading} onClick={back}>‹　{zh?'选择模型':'Choose model'}</button>
      <button type="button" onClick={()=>select(true)}>{zh?'默认':'Default'}</button>
      <button type="button" className="astra" aria-pressed={active==='6.3 Astra'} onClick={()=>select(false)}>
        GPT-6.3 Astra {active==='6.3 Astra'&&<span aria-hidden="true">✓</span>}
      </button>
      {unavailable.map(name=><button key={name} type="button" aria-disabled="true" onClick={()=>{
        leaveLegacy()
        setAttempt(n=>n+1)
      }}>{name}</button>)}
      <button type="button" ref={trigger} className="legacy-trigger" aria-expanded={legacy}
        aria-controls={legacy?'legacy':undefined}
        onPointerEnter={e=>{if(e.pointerType==='mouse'&&e.currentTarget.closest('#models')?.getAttribute('data-side')!=='stack')open(false)}}
        onClick={()=>open(true)}
        onKeyDown={e=>{if(e.key==='ArrowRight'){e.preventDefault();open(true)}}}>
        {title}<span aria-hidden="true">{active!=='6.3 Astra'?'✓　':''}›</span>
      </button>
    </div>
    {legacy&&<div className="classic-list" id="legacy" onPointerEnter={keepOpen} role="group" aria-label={title}>
      <button type="button" className="models-back" onClick={close}>‹　{title}</button>
      {children}
    </div>}
    <div className="effort-status" role="status">
      {attempt>0&&<span key={attempt} className="effort-toast">{zh?'你选得很好。我们决定继续用'+active+'。':'Excellent choice. We’ll keep using '+active+'.'}</span>}
    </div>
  </div>
}

export function ModelSlider({model,lang,fast,busy,choose,toggle,lastAstra,children}:{
  model:ModelId,lastAstra:ModelId,lang:Lang,fast:boolean,busy:boolean,choose:(model:ModelId)=>void,toggle:()=>void,children:ReactNode
}){
  const zh=lang==='zh'
  const selected=levels.findIndex(level=>level.model===model)
  const [preview,setPreview]=useState<number|null>(null)
  const [hint,setHint]=useState(0)
  const [pop,setPop]=useState<number|null>(null)
  const [listing,setListing]=useState(false)
  const [hover,setHover]=useState<number|null>(null)
  const navigation=useRef<HTMLButtonElement>(null)
  const restoreFocus=useRef(false)
  function back(){
    restoreFocus.current=!composingMessage()
    setListing(false)
  }
  useLayoutEffect(()=>{
    if(restoreFocus.current)navigation.current?.focus({preventScroll:true})
    restoreFocus.current=false
  },[listing])
  const pointer=useRef<{id:number,start:number,moved:boolean}|null>(null)
  const motion=useRef<Animation[]>([])
  const rail=useRef<HTMLDivElement>(null)
  const position=preview??Math.max(selected,0)
  const index=Math.round(position)
  const level=levels[index]
  const pro=level.model==='yes-pro'
  const nativeIndex=Math.max(0,stops.indexOf(selected))
  const label=selected<0&&preview===null?MODELS.find(m=>m.id===model)?.name:level[lang]
  useEffect(()=>{
    if(!hint)return
    const timer=setTimeout(()=>setHint(0),2300)
    return ()=>clearTimeout(timer)
  },[hint])
  function stopMotion(){
    motion.current.forEach(animation=>animation.cancel())
    motion.current=[]
  }
  function commit(n:number,tap=false){
    stopMotion()
    setPreview(null)
    const requested=levels[n].model
    const nearest=stops.reduce((best,i)=>Math.abs(i-n)<Math.abs(best-n)?i:best)
    if(tap&&!requested&&rail.current&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const destination=nearest
      const frames=[Math.max(0,selected),n,destination].map((index,i)=>({
        transform:'translateX('+index/last*100+'%)',offset:[0,.38,1][i],
        easing:i===0?'ease-out':'cubic-bezier(.2,1.18,.4,1)'
      }))
      motion.current=Array.from(rail.current.parentElement!.querySelectorAll('.effort-carriage'),
        part=>part.animate(frames,{duration:360}))
    }
    // Time the pulse to the thumb's arrival. Dragging has already done the travel.
    const delay=tap&&!requested?265:preview!==null?0:155
    setPop(nearest===last&&selected!==last?delay:null)
    choose(levels[nearest].model!)
    setHint(old=>requested?0:old+1)
  }
  function read(e:PointerEvent<HTMLInputElement>){
    const box=rail.current!.getBoundingClientRect()
    return Math.max(0,Math.min(last,(e.clientX-box.left)*last/box.width))
  }
  function cancel(){
    pointer.current=null
    setPreview(null)
  }
  if(listing)return <Families zh={zh} active={selected<0?label!:'6.3 Astra'} back={back}
    select={reset=>{
      choose(reset?'yes-instant':selected<0?lastAstra:model)
      back()
    }}>{children}</Families>
  return <section className="effort" data-pro={pro}>
    <div className="effort-head">
      <button type="button" className="fast" aria-pressed={fast} aria-label="Fast" data-tip="Fast" onClick={toggle}><Bolt/></button>
      <button type="button" ref={navigation} className="model-family" aria-label={(zh?'选择模型，':'Choose model, ')+(selected<0?label:'6.3 Astra')} onClick={()=>{setHint(0);setPop(null);setHover(null);setListing(true)}}>
        <strong key={label}>{label}</strong>
        <span>{selected<0&&preview===null?(zh?'旧版模型':'Legacy'):'6.3 Astra'}<svg viewBox="0 0 12 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m3 2 6 6-6 6"/></svg></span>
      </button>
      <button type="button" className="effort-reset" data-tip={zh?'恢复默认设置':'Reset to defaults'} aria-label={zh?'恢复默认设置':'Reset to defaults'}
        onClick={()=>{commit(0);if(fast)toggle()}}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 4v6h6M3 10a9 9 0 1 1 1 7"/>
        </svg>
      </button>
    </div>
    <div className={'effort-scale'+(preview!==null?' dragging':'')+(selected<0&&preview===null?' inactive':'')}>
      <div className="effort-rail" aria-hidden="true">
        <div className="effort-progress">
          <div className="effort-carriage" style={{transform:'translateX('+position/last*100+'%)'}}>
            <div className="effort-fill">
              {pro&&<div className="pro-sparks">{sparks}</div>}
            </div>
          </div>
        </div>
        <div className="effort-carriage cap" style={{transform:'translateX('+position/last*100+'%)'}}>
          <div className="effort-thumb"/>
        </div>
        {pop!==null&&pro&&<div className="pro-pop" style={{'--landing':pop+'ms'} as CSSProperties}
          onAnimationEnd={e=>{if(e.animationName==='pro-flash')setPop(null)}}>{burst}</div>}
        <div className="effort-marks" ref={rail}>{levels.map((l,i)=><i key={l.en} className={(hover===i?'pointed ':'')+(i<position?'filled':'')} style={{left:i/last*100+'%'}}/>)}</div>
      </div>
      <input type="range" min={0} max={stops.length-1} step={1} value={nativeIndex}
        aria-label={zh?'推理强度，使用左右方向键调整':'Effort, adjust with the left and right arrows'} aria-valuetext={label} aria-describedby={pro?'pro-note':undefined}
        onPointerDown={e=>{
          if(!e.isPrimary||e.button!==0)return
          e.preventDefault()
          if(!composingMessage())e.currentTarget.focus({preventScroll:true})
          stopMotion()
          setPop(null)
          setHover(null)
          pointer.current={id:e.pointerId,start:e.clientX,moved:false}
          e.currentTarget.setPointerCapture(e.pointerId)
          setHint(0)
        }}
        onPointerLeave={()=>setHover(null)}
        onPointerMove={e=>{
          const gesture=pointer.current
          if(!gesture&&e.pointerType==='mouse'&&!e.buttons)setHover(Math.round(read(e)))
          if(!gesture||gesture.id!==e.pointerId)return
          if(!gesture.moved&&Math.abs(e.clientX-gesture.start)<3)return
          gesture.moved=true
          setPreview(read(e))
        }}
        onPointerUp={e=>{
          if(pointer.current?.id!==e.pointerId)return
          const tap=!pointer.current.moved
          pointer.current=null
          commit(Math.round(read(e)),tap)
        }}
        onLostPointerCapture={e=>{if(pointer.current?.id===e.pointerId)cancel()}} onPointerCancel={cancel}
        onKeyDown={e=>{
          if(e.key==='Enter')e.preventDefault()
          if(e.key==='Home'||e.key==='End'){
            e.preventDefault()
            commit(e.key==='Home'?0:last)
          }
        }}
        onChange={e=>{if(pointer.current===null)commit(stops[e.currentTarget.valueAsNumber])}}/>
    </div>
    {pro&&<div className="effort-caption">
      <span id="pro-note">{zh?'不额外消耗任何额度':'Uses no extra credits'}</span>
    </div>}
    <div className="effort-status" role="status">
      {hint?<span key={hint} className="effort-toast">{zh?'你选这个 effort 也没用':'That effort won’t change my mind.'}</span>
        :busy?<span className="sr">{zh?'下条消息生效':'Applies next turn'}</span>:null}
    </div>
  </section>
}
