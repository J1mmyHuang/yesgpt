const loop = 'M-20.785 12V-24C-20.785-51.5 9.6-54.2 18.25-33.5'
const check = 'M-10.2 0.7L-3.2 7.8 10.6-8.1'
const angles = [0, 60, 120, 180, 240, 300]

export function Mark({size}:{size:number}){
  return <svg className="yes-mark" width={size} height={size} viewBox="-52 -52 104 104" aria-hidden="true"
    fill="none" stroke="currentColor" strokeWidth="7.1" strokeLinecap="round" strokeLinejoin="round">
    {angles.map(angle=><path key={angle} d={loop} transform={'rotate('+angle+')'}/>)}
    <path d={check} strokeWidth="8"/>
  </svg>
}

export function drawMark(ctx:CanvasRenderingContext2D,x:number,y:number,size:number){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(size/104,size/104)
  ctx.strokeStyle='#141414'
  ctx.lineCap='round'
  ctx.lineJoin='round'
  ctx.lineWidth=7.1
  for(const angle of angles){
    ctx.save()
    ctx.rotate(angle*Math.PI/180)
    ctx.stroke(new Path2D(loop))
    ctx.restore()
  }
  ctx.lineWidth=8
  ctx.stroke(new Path2D(check))
  ctx.restore()
}
