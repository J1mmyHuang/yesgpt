const assert=require('node:assert/strict')

async function checkReturn(page){
  const box=page.locator('.composer textarea')
  await box.fill('第一行第二行')
  assert.equal(await box.getAttribute('enterkeyhint'),'enter')
  await box.evaluate(t=>t.setSelectionRange(3,3))
  await box.press('Enter')
  await box.press('Enter')
  assert.equal(await box.inputValue(),'第一行\n\n第二行')
  assert.equal(await page.locator('.user-text').count(),0)
  assert.equal(await page.locator('.composer.expanded').count(),1)
  await page.tap('.send')
  await page.waitForSelector('.assistant:not(.live) .actions')
  assert.deepEqual(await page.locator('.user-text').allTextContents(),['第一行\n\n第二行'])

  await page.tap('.temp')
  await page.waitForSelector('.temporary')
  await box.fill('/pro')
  await page.waitForSelector('#commands')
  const model=await page.textContent('.model-tag')
  await box.press('Enter')
  assert.equal(await box.inputValue(),'/pro\n')
  assert.equal(await page.textContent('.model-tag'),model)
  assert.equal(await page.locator('.user-text').count(),0)
  await box.fill('临时草稿')
  await box.dispatchEvent('keydown',{key:'Enter',isComposing:true,bubbles:true})
  assert.equal(await box.inputValue(),'临时草稿')
  await box.press('Enter')
  assert.equal(await box.inputValue(),'临时草稿\n')
  await page.tap('.end-temp')
}

// Use a short viewport to exercise the same layout as an open software keyboard.
module.exports=async function mobileChat(browser,url){
  const {devices}=require('playwright-core')
  const ctx=await browser.newContext({userAgent:devices['iPhone 13'].userAgent,locale:'zh-CN',colorScheme:'light',isMobile:true,hasTouch:true,
    viewport:{width:419,height:450},deviceScaleFactor:3,reducedMotion:'reduce'})
  try{
    const page=await ctx.newPage()
    page.setDefaultTimeout(8000)
    await page.goto(url)
    await checkReturn(page)
    console.log('iPhone Return and send passed')
    await page.tap('.new-regular')
    await page.waitForSelector('.main.home')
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

  // Exercise the desktop identity iPadOS Safari exposes in desktop mode.
  const tablet=await browser.newContext({locale:'zh-CN',hasTouch:true,reducedMotion:'reduce',
    userAgent:devices['Desktop Safari'].userAgent,viewport:{width:1180,height:820}})
  try{
    const page=await tablet.newPage()
    page.setDefaultTimeout(8000)
    await page.addInitScript(()=>{
      Object.defineProperty(navigator,'platform',{value:'MacIntel'})
      Object.defineProperty(navigator,'maxTouchPoints',{value:5})
    })
    await page.goto(url)
    await checkReturn(page)
    console.log('iPad desktop mode Return and send passed')
  }finally{await tablet.close()}
}
