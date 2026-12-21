import {useEffect, useLayoutEffect, useRef, useState} from 'react'

// Use one floating label across the workspace, including inside open popovers.
export function Tooltip(){
  const [target,setTarget]=useState<HTMLElement|null>(null)
  const tip=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    let timer:number|undefined
    let anchor:HTMLElement|null=null
    function hide(){
      clearTimeout(timer)
      anchor=null
      setTarget(null)
    }
    function enter(event:PointerEvent|FocusEvent){
      if(!(event.target instanceof Element))return
      const el=event.target.closest<HTMLElement>('[data-tip]')
      if(!el||el===anchor||el.matches(':disabled,[aria-expanded=true]'))return
      if('pointerType' in event){
        if(event.pointerType!=='mouse'||event.buttons)return
      }else if(!el.matches(':focus-visible'))return
      hide()
      anchor=el
      timer=window.setTimeout(()=>{
        if(el.isConnected&&!el.matches('[aria-expanded=true]'))setTarget(el)
      },event.type==='focusin'?0:320)
    }
    function leave(event:PointerEvent|FocusEvent){
      if(anchor&&event.target instanceof Node&&anchor.contains(event.target)
        &&!(event.relatedTarget instanceof Node&&anchor.contains(event.relatedTarget)))hide()
    }
    document.addEventListener('pointerover',enter)
    document.addEventListener('pointerout',leave)
    document.addEventListener('focusin',enter)
    document.addEventListener('focusout',leave)
    document.addEventListener('pointerdown',hide,true)
    document.addEventListener('keydown',hide,true)
    window.addEventListener('scroll',hide,true)
    window.addEventListener('resize',hide)
    window.addEventListener('blur',hide)
    return ()=>{
      clearTimeout(timer)
      document.removeEventListener('pointerover',enter)
      document.removeEventListener('pointerout',leave)
      document.removeEventListener('focusin',enter)
      document.removeEventListener('focusout',leave)
      document.removeEventListener('pointerdown',hide,true)
      document.removeEventListener('keydown',hide,true)
      window.removeEventListener('scroll',hide,true)
      window.removeEventListener('resize',hide)
      window.removeEventListener('blur',hide)
    }
  },[])
  useLayoutEffect(()=>{
    const el=tip.current
    if(!target||!el||!target.isConnected)return
    el.showPopover?.()
    const box=target.getBoundingClientRect()
    const {offsetWidth:w,offsetHeight:h}=el
    const below=box.bottom+h+10<=innerHeight
    el.style.left=Math.max(8,Math.min(innerWidth-w-8,box.left+(box.width-w)/2))+'px'
    el.style.top=Math.max(6,below?box.bottom+2:box.top-h-2)+'px'
    const observer=new MutationObserver(()=>{
      if(!target.isConnected||!target.getClientRects().length)setTarget(null)
    })
    observer.observe(document.body,{childList:true,subtree:true})
    return ()=>{observer.disconnect();el.hidePopover?.()}
  },[target])
  if(!target)return null
  const mac=/Mac|iPhone|iPad/.test(navigator.platform)
  const symbols:Record<string,string>={Shift:'⇧',Ctrl:'⌃'}
  const keys=target.dataset.keys?.split(' ')
  return <div ref={tip} popover="manual" className="hover-tip" role="tooltip">
    {target.dataset.tip}
    {keys&&<span>{keys.map(key=><kbd key={key}>{mac?symbols[key]??key:key}</kbd>)}</span>}
  </div>
}
