import type { ModelId } from './types'

export const commands = [
  ['instant','立即赞同','Instant'],
  ['high','让反方想想','High'],
  ['pro','召开专家会议','Pro'],
  ['fast','开启快速回复','Enable Fast'],
  ['standard','恢复标准速度','Standard speed'],
  ['skip','跳过本次思考','Skip thinking'],
  ['stop','停止回复','Stop generating'],
  ['new','新建聊天','New chat'],
  ['temp','新建临时聊天','New temporary chat'],
  ['5.4','经典 5.4','Classic 5.4'],
  ['o3','经典 o3','Classic o3'],
  ['mini','经典 mini','Classic mini'],
] as const

type Command = typeof commands[number][0]
const models: Partial<Record<Command,ModelId>> = {
  instant:'yes-instant',high:'yes-high',pro:'yes-pro',
  '5.4':'yesgpt-5.4',o3:'yesgpt-o3',mini:'yesgpt-mini',
}

export function suggestions(text:string) {
  if (!/^\/[a-z0-9.]*$/i.test(text)) return []
  const prefix=text.slice(1).toLowerCase()
  return commands.filter(([name])=>name.startsWith(prefix))
}

// Only complete tokens at the start of the message are commands.
export function parseCommand(text:string) {
  let prompt=text
  let model:ModelId|undefined
  let fast:boolean|undefined
  while(prompt.startsWith('/')){
    const token=prompt.split(/\s/,1)[0]
    const key=token.slice(1).toLowerCase()
    const name=key==='thinking'?'high':commands.find(([item])=>item===key)?.[0]
    if(!name) break
    const rest=prompt.slice(token.length).trimStart()
    if(models[name]) model=models[name]
    else if(name==='fast'||name==='standard') fast=name==='fast'
    else if(name==='temp'&&text===prompt) return {action:name,privateText:rest}
    else if(!rest && text===prompt) return {action:name}
    else break
    prompt=rest
  }
  if(model||fast!==undefined) return {model,fast,prompt}
}
