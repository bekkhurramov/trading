import {test,expect} from '@playwright/test'
import {createClient} from '@supabase/supabase-js'
import {blank} from '../../src/services/documentModel'
import {loadEnv} from 'vite'

for (const width of [390,1366]) {
 test('journal, knowledge and courses at '+width+'px',async({page,context})=>{
  test.setTimeout(120000)
  await page.setViewportSize({width,height:900})
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const label=(name:string)=>page.getByLabel(name,{exact:true})
  const back=()=>button('Ro‘yxatga').click()
  const fits=async()=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await page.goto('/kundalik')
  await button('Yangi yozuv').click()
  await label('Sarlavha').fill('Sahifa')
  await label('Sana va vaqt').fill('2026-12-21T16:40')
  await label('Teglar').fill('maktab, qayd')
  for(const name of ['Kunlik maqsadlar','Bugun o‘rganganlarim','Yo‘l qo‘ygan xatolarim','Kayfiyat va hissiyotlar','Muhim xulosalar','Ertangi reja']){
   await label(name).fill('  '+name+'\nIkkinchi qator  ')
  }
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>undefined))
  await context.setOffline(true)
  const body='  Ikki  so‘z\n\nQator oxiri  '
  await label('Asosiy matn').fill(body)
  await page.getByText('Qurilmaga saqlandi',{exact:true}).waitFor()
  await page.reload()
  await context.setOffline(false)
  await expect(label('Asosiy matn')).toHaveValue(body)
  await expect(label('Ertangi reja')).toHaveValue('  Ertangi reja\nIkkinchi qator  ')
  for(const action of ['Qalin','Kursiv','Ro‘yxat','Raqamli ro‘yxat','Jadval','Havola']){
   const previous=await label('Asosiy matn').inputValue()
   await button(action).click()
   await expect(label('Asosiy matn')).not.toHaveValue(previous)
  }
  await label('Asosiy matn').fill('**Qalin**\n\n- Bir\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n[Havola](https://example.org)')
  await button('Ko‘rib chiqish').click()
  await expect(page.locator('.markdown-output strong')).toHaveText('Qalin')
  await expect(page.locator('.markdown-output li')).toHaveText('Bir')
  await expect(page.locator('.markdown-output td')).toHaveCount(2)
  await expect(page.locator('.markdown-output a')).toHaveAttribute('href','https://example.org')
  await button('Yozish').click()
  await page.locator('input[type=file]').setInputFiles({name:'qayd.txt',mimeType:'text/plain',buffer:Buffer.from('  Qayd\n')})
  await page.getByRole('button',{name:'qayd.txt'}).waitFor()
  await page.reload()
  const download=page.waitForEvent('download')
  await button('qayd.txt').click()
  expect((await download).suggestedFilename()).toBe('qayd.txt')
  await button('Faylni olib tashlash').click()
  await expect(button('qayd.txt')).toHaveCount(0)
  await button('Qorong‘i mavzu').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark')
  await fits()
  await button('Yorug‘ mavzu').click()
  await back()
  await label('Qidirish').fill('yot matn')
  await expect(page.locator('.doc-row')).toHaveCount(0)
  await label('Qidirish').fill('Sahifa')
  await label('Filtr').selectOption('maktab')
  await button('O‘chirish').click()
  await expect(page.locator('.doc-row')).toHaveCount(0)
  await button('Savat').click();await button('Tiklash').click();await button('Faol yozuvlar').click()
  await button('Tahrirlash').click()
  await expect(label('Sarlavha')).toHaveValue('Sahifa')
  await page.goto('/bilimlar')
  await button('Kategoriya').click();await label('Yangi kategoriya').fill('Tarix');await button('Kategoriya yaratish').click()
  await button('Yangi mavzu').click()
  await label('Sarlavha').fill('Mavzu');await page.getByRole('combobox',{name:'Kategoriya',exact:true}).selectOption({label:'Tarix'})
  await label('Sevimli').check();await label('O‘rganilgan').check()
  await label('Asosiy matn').fill('Konspekt');await button('Savol qo‘shish').click()
  await label('Savol 1').fill('Qachon?');await label('Javob 1').fill('Kecha')
  await back();await label('Filtr').selectOption(':favorite');await label('Qidirish').fill('Kecha')
  await button('Tahrirlash').click();await expect(label('Javob 1')).toHaveValue('Kecha')
  await button('Savolni olib tashlash').click()
  await page.getByRole('combobox',{name:'Kategoriya',exact:true}).selectOption('finance');await back()
  await label('Qidirish').fill('');await label('Filtr').selectOption('finance')
  await expect(page.locator('.doc-row')).toHaveCount(1)
  await page.goto('/oqish');await button('Kurs qo‘shish').click()
  await label('Kurs nomi').fill('Tarix kursi');await label('O‘qituvchi').fill('Ustoz')
  await label('Boshlanish sanasi').fill('2026-12-01');await label('Asosiy matn').fill('Dars qaydi')
  await button('Dars qo‘shish').click();await label('Dars nomi 1').fill('Kirish')
  await button('Dars qo‘shish').click();await label('Dars nomi 2').fill('Davomi')
  await label('Dars yakunlandi 1').check();await expect(page.locator('progress')).toHaveJSProperty('value',50)
  await back();await button('Oxirgi yozuvni davom ettirish').click()
  await expect(label('Asosiy matn')).toHaveValue('Dars qaydi')
  await button('Darsni olib tashlash').last().click();await expect(page.locator('progress')).toHaveJSProperty('value',100)
  await fits();expect(errors).toEqual([])
 })
}

test('autosave failure retains the text and retry survives reload',async({page})=>{
 await page.goto('/kundalik')
 await page.getByRole('button',{name:'Yangi yozuv'}).click()
 const input=page.getByLabel('Asosiy matn')
 await input.waitFor()
 await page.addScriptTag({content:`(()=>{
   const original=IDBObjectStore.prototype.put
   IDBObjectStore.prototype.put=function(...args){
     if(this.name==='docs' && document.documentElement.dataset.testQuota==='full'){
       throw new DOMException('Test quota','QuotaExceededError')
     }
     return original.apply(this,args)
   }
   document.documentElement.dataset.testQuota='full'
 })()`})
 await input.fill('  Nusxa\n')
 await expect(page.locator('.editor-top small')).toContainText('saqlanmadi')
 await expect(input).toHaveValue('  Nusxa\n')
 await page.evaluate(()=>delete document.documentElement.dataset.testQuota)
 await page.getByRole('button',{name:'Saqlashni qayta urinish'}).click()
 await expect(page.locator('.editor-top small')).toHaveText('Qurilmaga saqlandi')
 await page.reload()
 await expect(input).toHaveValue('  Nusxa\n')
})

test('live classroom documents and legacy RLS isolation',async()=>{
 const email=process.env.JOURNAL_TEST_EMAIL, second=process.env.SECOND_TEST_EMAIL
 test.skip(!email||!second||!process.env.JOURNAL_TEST_PASSWORD||!process.env.SECOND_TEST_PASSWORD,'Two disposable accounts required')
 const env=loadEnv('production',process.cwd())
 const client=()=>createClient(env.VITE_SUPABASE_URL,env.VITE_SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}})
 const a=client(),b=client(),anon=client()
 const first=await a.auth.signInWithPassword({email:email!,password:process.env.JOURNAL_TEST_PASSWORD!})
 expect(first.error).toBeNull()
 expect((await b.auth.signInWithPassword({email:second!,password:process.env.SECOND_TEST_PASSWORD!})).error).toBeNull()
 for(const table of ['journal_entries','workspace_documents']){
  const id=crypto.randomUUID(),owner_id=first.data.user!.id
  const data=table==='journal_entries'?{body:'QA',kind:'study'}:{kind:'topic',revision:crypto.randomUUID(),content:{...blank('topic').content,title:'QA'}}
  const row:Record<string,unknown>={id,owner_id,...data}
  expect((await a.from(table).insert(row)).error).toBeNull()
  expect((await a.from(table).upsert(row,{onConflict:'owner_id,id',ignoreDuplicates:true})).error).toBeNull()
  expect((await a.from(table).select('id').eq('id',id)).data).toHaveLength(1)
  expect((await b.from(table).select('id').eq('id',id)).data).toEqual([])
  expect((await anon.from(table).select('id')).error).toBeTruthy()
  expect((await b.from(table).insert({...row,id:crypto.randomUUID()})).error).toBeTruthy()
  expect((await b.from(table).delete().eq('id',id)).error).toBeTruthy()
  if(table==='journal_entries')expect((await b.from(table).update({body:'foreign'}).eq('id',id)).error).toBeTruthy()
  else {
   expect((await b.from(table).update({content:{title:'foreign'}}).eq('id',id).select()).data).toEqual([])
   expect((await a.from(table).update({content:{...blank('topic').content,title:'own'}}).eq('id',id).select()).data).toHaveLength(1)
  }
 }
 await a.auth.signOut({scope:'local'});await b.auth.signOut({scope:'local'})
})
