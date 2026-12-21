import { drawMark } from './Mark'
import { useLayoutEffect, useRef } from 'react'
import type { ChatMessage } from './types'

export function Card({items,zh}:{items:ChatMessage[],zh:boolean}){
  const ref=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const canvas=ref.current!
    const ctx=canvas.getContext('2d')!
    const font='32px system-ui, sans-serif'
    ctx.font=font
    const blocks=items.map(m=>{
      const lines:string[]=[]
      let line=''
      for(const ch of Array.from(m.content.replaceAll('**','')).slice(0,350)){
        if(ch==='\n'||ctx.measureText(line+ch).width>804){
          lines.push(line)
          line=''
          if(ch==='\n')continue
        }
        line+=ch
      }
      lines.push(line)
      if(Array.from(m.content).length>350)lines.push('…')
      return {lines,user:m.role==='user'}
    })
    canvas.width=960
    canvas.height=252+blocks.reduce((h,b)=>h+b.lines.length*50+100,0)
    ctx.fillStyle='#f6f6f3'
    ctx.fillRect(0,0,960,canvas.height)
    ctx.fillStyle='#141414'
    ctx.font='bold 44px system-ui'
    drawMark(ctx,98,72,57)
    ctx.fillText('YesGPT',142,88)
    ctx.font='24px system-ui'
    ctx.fillText('yesgpt.j1m.my',700,85)
    let y=174
    for(const block of blocks){
      ctx.font='bold 23px system-ui'
      ctx.fillStyle=block.user?'#686860':'#097255'
      ctx.fillText(block.user?(zh?'我':'You'):'YesGPT',72,y)
      ctx.fillStyle='#161616'
      ctx.font=font
      for(const line of block.lines){y+=50;ctx.fillText(line,72,y)}
      y+=100
    }
    ctx.font='24px system-ui'
    ctx.fillStyle='#676760'
    ctx.fillText(zh?'戏仿聊天 · 永远站你这边':'Parody chat · Always on your side',72,canvas.height-58)
  },[items,zh])
  return <>
    <p>{zh?'仅包含下方预览的对话。请先检查隐私信息，长消息会截断。':'Only the preview is saved. Check for personal details. Long messages are clipped.'}</p>
    <canvas className="card" ref={ref} aria-label={zh?'对话预览':'Conversation preview'}/>
    <button className="solid" onClick={()=>{
      const a=document.createElement('a')
      a.href=ref.current!.toDataURL('image/png')
      a.download='YesGPT.png'
      a.click()
    }}>{zh?'保存图片':'Save PNG'}</button>
  </>
}
