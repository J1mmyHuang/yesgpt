import {useEffect,useState} from 'react'
import type {ModelId} from './types'

const stages = {
  'yes-thinking':[
    ['正在寻找反例…','Looking for counterexamples…'],
    ['正在听取反方意见…','Hearing the opposition…'],
    ['反方正在修改立场…','The opposition is switching sides…'],
  ],
  'yes-pro':[
    ['正在召集三位独立专家…','Convening three independent experts…'],
    ['正在核实三位专家的身份…','Checking their credentials…'],
    ['三位专家都是我，正在分开投票…','Voting separately as me, myself and I…'],
    ['正在起草一致意见…','Drafting a unanimous verdict…'],
  ],
}
export function LiveThought({model,zh,name,text,started,duration,skip}:{
  model:ModelId,zh:boolean,name:string,text:string,started:number,duration:number,skip:()=>void
}){
  const [now,tick]=useState(()=>performance.now())
  useEffect(()=>{
    const timer=setInterval(()=>tick(performance.now()),250)
    return ()=>clearInterval(timer)
  },[])
  const elapsed=Math.max(0,now-started)
  const steps=model==='yes-pro'||model==='yes-thinking'?stages[model]:null
  const status=steps&&duration>=4000
    ? steps[Math.min(steps.length-1,Math.floor(elapsed/duration*steps.length))][zh?0:1]
    : (zh?'思考中…':'Thinking…')
  return <div className="pending-answer">
    <details className="thinking-live">
      <summary className="think-toggle">{name} · {status}</summary>
      <div className="think-body">{text}</div>
    </details>
    <button type="button" className="skip" onClick={skip}>{zh?'跳过':'Skip'}</button>
  </div>
}
