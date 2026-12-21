const assert=require('node:assert/strict')

// Use a short viewport to exercise the same layout as an open software keyboard.
module.exports=async function mobileChat(browser,url){
  const ctx=await browser.newContext({locale:'zh-CN',colorScheme:'light',isMobile:true,hasTouch:true,
    viewport:{width:419,height:450},deviceScaleFactor:3,reducedMotion:'reduce'})
  try{
    const page=await ctx.newPage()
    page.setDefaultTimeout(8000)
    await page.goto(url)
    const box=page.locator('.composer textarea')
    await box.fill('测试消息。'.repeat(145))
    await page.tap('.send')
    await page.waitForSelector('.assistant:not(.live) .actions')
    const frame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    for(const [width,height] of [[419,450],[390,844],[375,380]]){
      await page.setViewportSize({width,height})
      await box.fill('开会有效。')
      await frame()
      const metrics=await page.evaluate(()=>{
        const el=s=>document.querySelector(s)
        const rect=s=>el(s).getBoundingClientRect()
        const form=rect('.composer'),text=rect('.composer textarea')
        const center=r=>r.y+r.height/2
        const through=(x,y)=>!!document.elementFromPoint(x,y)?.closest('.thread')
        return {
          offset:center(text)-center(rect('.send')),
          overlaps:rect('.thread').bottom>=form.bottom,
          clear:through(form.right-3,form.top+2)&&through(form.left+3,form.top+2),
          solid:!through(form.left+24,center(form))&&getComputedStyle(el('.composer')).backgroundColor==='rgb(255, 255, 255)',
          footer:getComputedStyle(el('.composer-wrap')).backgroundColor,
          inset:parseFloat(getComputedStyle(el('.thread')).scrollPaddingBottom),
          footerHeight:el('.composer-wrap').offsetHeight
        }
      })
      console.log('Mobile composer',width,height,metrics)
      assert(Math.abs(metrics.offset)<=1)
      assert(metrics.overlaps&&metrics.clear&&metrics.solid)
      assert.equal(metrics.footer,'rgba(0, 0, 0, 0)')
      assert.equal(metrics.inset,metrics.footerHeight)
      await box.fill('多行草稿\n'.repeat(6))
      await frame()
      assert(await page.evaluate(()=>{
        const list=document.querySelector('.thread')
        list.scrollTop=list.scrollHeight
        const last=document.querySelector('.assistant .actions')
        return last.getBoundingClientRect().bottom<=document.querySelector('.composer').getBoundingClientRect().top
      }))
    }
    await box.fill('开会有效。')
    await page.tap('.model-btn')
    await page.waitForSelector('.effort-scale')
    const highlights=await page.evaluate(()=>['.model-btn','#models','.effort-scale','.effort-scale input'].map(s=>
      getComputedStyle(document.querySelector(s)).getPropertyValue('-webkit-tap-highlight-color')))
    console.log('Effort tap colors',highlights)
    assert(highlights.every(color=>color==='rgba(0, 0, 0, 0)'||color==='transparent'))
    const rail=await page.locator('.effort-marks').boundingBox()
    await page.touchscreen.tap(rail.x+rail.width/2,rail.y+rail.height/2)
    await page.waitForFunction(()=>document.querySelector('.effort-scale input')?.value==='1')
    assert.equal(await box.inputValue(),'开会有效。')
    await page.keyboard.press('Escape')
    await page.evaluate(()=>document.querySelector('.thread').scrollTop=0)
    await page.tap('.jump')
    await frame()
    assert(await page.evaluate(()=>{
      const list=document.querySelector('.thread')
      return list.scrollHeight-list.scrollTop-list.clientHeight<3
    }))
  }finally{await ctx.close()}
}
