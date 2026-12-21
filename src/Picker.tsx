import {useLayoutEffect,useRef} from 'react'
import type {ReactNode,RefObject} from 'react'

// Anchor to the controls, including when the virtual keyboard resizes the viewport.
export function Picker({anchor,slash,label,children}:{
  anchor:RefObject<HTMLElement|null>,slash?:boolean,label:string,children:ReactNode
}){
  const ref=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const el=ref.current!,button=anchor.current!
    const viewport=window.visualViewport
    const form=button.closest('form')!
    function position(){
      const box=button.getBoundingClientRect()
      const edge=slash?form.getBoundingClientRect():box
      const y=viewport?.offsetTop??0
      const bottom=y+(viewport?.height??innerHeight)
      const phone=!slash&&innerWidth<=600
      // Keep the trigger tappable when an active conversation pins the form
      // to the keyboard. Dock only when there is room below the trigger.
      const short=bottom-y<500||innerHeight-(viewport?.height??innerHeight)>100
      // Leave room for the Pro caption when deciding which edge to anchor to.
      const extra=el.querySelector('.effort[data-pro=false]')?21:0
      const wanted=el.scrollHeight+extra
      if(phone&&short&&bottom-edge.bottom>=120&&!el.querySelector('.families')){
        el.classList.add('docked')
        el.style.maxHeight=(bottom-y-8)+'px'
        const dockTop=bottom-el.offsetHeight
        if(dockTop-extra>=edge.bottom+6){
          el.dataset.room='true'
          el.style.left=(innerWidth-el.offsetWidth)/2+'px'
          el.style.top=dockTop+'px'
          return
        }
      }
      el.classList.remove('docked')
      const before=edge.top-y-20,after=bottom-edge.bottom-20
      const above=slash||phone
        ?before>=Math.min(wanted,340)||before>=after
        :after<Math.min(144,wanted)&&before>after
      el.style.maxHeight=Math.max(40,Math.min(420,above?before:after))+'px'
      // Fast and the model name resize the button toward the left. Anchor
      // the slider to its stable right edge so the marks stay under the pointer.
      const left=slash?edge.left:phone?(innerWidth-el.offsetWidth)/2:edge.right-el.offsetWidth
      const rightLimit=innerWidth-el.offsetWidth-10
      // Reserve the right column before hovering so the trigger stays put.
      const sidePanel=!slash&&!phone&&el.querySelector('.families')
      const reserve=sidePanel?Math.min(260,Math.max(220,rightLimit-left)):0
      el.style.left=Math.max(10,Math.min(left,rightLimit-reserve))+'px'
      if(!slash){
        el.dataset.room=String((above?before:after)>=wanted)
        el.dataset.above=String(above)
        el.dataset.side=phone?'stack':'right'
        if(reserve)el.style.setProperty('--legacy-width',reserve+'px')
      }
      const top=above?edge.top-el.offsetHeight-8:edge.bottom+8
      el.style.top=Math.max(y+6,Math.min(top,bottom-el.offsetHeight-6))+'px'
    }
    el.showPopover?.()
    position()
    // In a short viewport both views can be capped at the same height.
    const view=new MutationObserver(position)
    if(!slash)view.observe(el,{childList:true})
    const observer=new ResizeObserver(position)
    observer.observe(el)
    observer.observe(form)
    observer.observe(button)
    observer.observe(document.documentElement)
    const main=button.closest('main')
    if(main)observer.observe(main)
    window.addEventListener('resize',position)
    window.addEventListener('scroll',position,true)
    viewport?.addEventListener('resize',position)
    viewport?.addEventListener('scroll',position)
    return ()=>{
      observer.disconnect()
      view.disconnect()
      window.removeEventListener('resize',position)
      window.removeEventListener('scroll',position,true)
      viewport?.removeEventListener('resize',position)
      viewport?.removeEventListener('scroll',position)
      el.hidePopover?.()
    }
  },[anchor,slash])
  return <div className={slash?'model-menu commands':'model-menu'} ref={ref} popover="manual"
    role={slash?'listbox':'group'} aria-label={label} id={slash?'commands':'models'}>{children}</div>
}
