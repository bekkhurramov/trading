import { test, expect } from '@playwright/test'

for (const width of [390,768,1366,1920]) {
  test('workspace navigation and layout at '+width, async ({page}) => {
    test.setTimeout(90000)
    await page.setViewportSize({width,height:900})
    const errors:string[]=[]
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto('/')
    await page.getByLabel('Yangi vazifa',{exact:true}).fill('Rejani tekshirish')
    await page.getByRole('button',{name:'Yangi vazifa qo‘shish'}).click()
    await page.getByLabel('Rejani tekshirish',{exact:true}).check()
    await page.reload()
    await expect(page.getByLabel('Rejani tekshirish',{exact:true})).toBeChecked()
    const png=await page.evaluate(()=>document.createElement('canvas').toDataURL('image/png').split(',')[1])
    await page.locator('.identity input[type=file]').setInputFiles({name:'profil.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
    await expect(page.locator('.identity img')).toBeVisible()
    if(width<=800){
      await page.getByRole('button',{name:'Menyu',exact:true}).click()
      await expect(page.getByRole('navigation',{name:'Asosiy menyu'})).toBeVisible()
    }else{
      await page.getByLabel('Menyuni yig‘ish').click()
      await page.getByLabel('Menyuni kengaytirish').click()
    }
    const paths=await page.locator('#sidebar nav a').evaluateAll(links=>links.map(el=>el.getAttribute('href')!))
    expect(paths.length).toBe(11)
    await page.getByRole('navigation',{name:'Asosiy menyu'}).getByRole('link',{name:'Kun tartibim'}).click()
    await page.getByLabel('Ish mavsumi').selectOption('summer')
    await page.getByText('Avvalgi ish jadvali va sozlamalar',{exact:true}).click()
    await page.getByLabel('Yozgi ish jadvali').fill('09:00–17:00')
    await page.getByLabel('Yozgi ish jadvali').press('Tab')
    await page.keyboard.press('Control+k')
    await page.getByLabel('Global qidiruv matni').fill('Dashboard')
    await page.getByRole('dialog').getByRole('link').click()
    await expect(page.locator('main h1')).toContainText('Xurramov')
    await page.goto('/ish')
    await expect(page.getByText('09:00–17:00',{exact:true})).toBeVisible()
    for(const theme of ['dark','light']){
      await page.getByLabel(theme==='dark'?'Qorong‘i mavzu':'Yorug‘ mavzu').click()
      for(const path of [...paths,'/ish','/moliyaviy-talim','/salomatlik','/sport','/ibodat','/moliya','/odatlar','/psixologiya']){
        await page.goto(path)
        await expect(page.locator('main h1')).toBeVisible()
        await expect(page.locator('html')).toHaveAttribute('data-theme',theme)
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
        if(path==='/'){
          expect(await page.evaluate(()=>{
            const boxes=Array.from(document.querySelectorAll('.dashboard-life>section,.dashboard-column>section')).map(el=>el.getBoundingClientRect())
            return boxes.every((a,i)=>boxes.slice(i+1).every(b=>a.right<=b.left || b.right<=a.left || a.bottom<=b.top || b.bottom<=a.top))
          })).toBe(true)
          await expect(page.locator('.identity img')).toBeVisible()
        }
      }
    }
    await page.getByRole('button',{name:'Bildirishnomalar'}).click()
    await expect(page.getByRole('dialog')).toContainText('Yangi bildirishnoma yo‘q')
    await page.keyboard.press('Escape')
    await page.getByLabel('Profil menyusi').click()
    await page.getByRole('link',{name:'Hisob sozlamalari'}).click()
    await expect(page).toHaveURL(/sozlamalar$/)
    expect(errors).toEqual([])
  })
}
