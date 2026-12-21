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
      const docked=phone&&short&&bottom-edge.bottom>=148&&!el.querySelector('.classic-list')
      el.classList.toggle('docked',docked)
      if(docked){
        el.style.maxHeight=Math.max(80,bottom-y-8)+'px'
        el.style.left=(innerWidth-el.offsetWidth)/2+'px'
        el.style.top=bottom-el.offsetHeight+'px'
        return
      }
      const before=edge.top-y-20,after=bottom-edge.bottom-20
      const above=before>=Math.min(el.scrollHeight,340)||before>=after
      el.style.maxHeight=Math.max(84,Math.min(420,above?before:after))+'px'
      el.style.left=Math.max(10,Math.min(phone?(innerWidth-el.offsetWidth)/2:edge.left,innerWidth-el.offsetWidth-10))+'px'
      const top=above?edge.top-el.offsetHeight-8:edge.bottom+8
      el.style.top=Math.max(y+6,Math.min(top,bottom-el.offsetHeight-6))+'px'
    }
    el.showPopover?.()
    position()
    const observer=new ResizeObserver(position)
    observer.observe(el)
    observer.observe(form)
    observer.observe(button)
    window.addEventListener('resize',position)
    window.addEventListener('scroll',position,true)
    viewport?.addEventListener('resize',position)
    viewport?.addEventListener('scroll',position)
    return ()=>{
      observer.disconnect()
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
