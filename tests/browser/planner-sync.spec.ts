import { expect, test, type BrowserContext } from '@playwright/test'
import { loadEnv } from 'vite'
import { blank, type Cached } from '../../src/services/documentModel'

test('legacy planner migration and fresh browser restore using a local API fixture', async ({browser,baseURL})=>{
  test.setTimeout(90000)
  const project = new URL(loadEnv('production',process.cwd()).VITE_SUPABASE_URL)
  const owner = crypto.randomUUID()
  const email = 'planner@example.invalid'
  const rows = new Map<string,Pick<Cached,'id'|'revision'|'content'|'kind'> & {owner_id:string}>()
  const contexts:BrowserContext[]=[]
  let loseResponse=false
  async function device(){
    const context=await browser.newContext({baseURL,serviceWorkers:'block'})
    contexts.push(context)
    await context.route(project.origin+'/**',async route=>{
      const request=route.request(), url=new URL(request.url())
      const send=(data:unknown,status=200)=>route.fulfill({status,json:data})
      if(url.pathname==='/auth/v1/token')return send({
        token_type:'bearer',access_token:'local-fixture-only',refresh_token:'fixture-refresh',expires_in:3600,
        user:{id:owner,email,aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}}
      })
      if(url.pathname==='/rest/v1/journal_entries')return send([])
      if(url.pathname!=='/rest/v1/workspace_documents')return send({},404)
      if(request.method()==='POST'){
        const row=request.postDataJSON()
        if(!rows.has(row.id))rows.set(row.id,row)
        return send([rows.get(row.id)],201)
      }
      if(request.method()==='PATCH'){
        const row=rows.get(url.searchParams.get('id')!.slice(3))
        if(!row||url.searchParams.get('revision')!=='eq.'+row.revision)return send([])
        Object.assign(row,request.postDataJSON())
        if(loseResponse){loseResponse=false;return route.abort()}
        return send([row])
      }
      const byId=url.searchParams.get('id')
      if(byId?.startsWith('eq.'))return send(rows.get(byId.slice(3)))
      const cursor=url.searchParams.get('id')?.slice(3) ?? ''
      return send([...rows.values()].filter(r=>r.id>cursor).sort((a,b)=>a.id.localeCompare(b.id)).slice(0,16))
    })
    return context.newPage()
  }
  async function login(page:Awaited<ReturnType<typeof device>>){
    await page.goto('/sozlamalar')
    await page.getByLabel('E-mail').fill(email)
    await page.getByLabel('Parol').fill('local-fixture')
    await page.getByRole('button',{name:'Kirish',exact:true}).click()
    await expect(page.getByRole('button',{name:'Hisobdan chiqish'})).toBeVisible()
  }
  try {
    const first=await device()
    await first.goto('/')
    const avatar=await first.evaluate(()=>{
      const image=document.createElement('canvas').toDataURL('image/png')
      const now=new Date()
      const day=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-')
      for(const [key,value] of Object.entries({avatar:image,summer:'09:15–18:15',season:'summer',
        'goal.fixture':'0Kitob o‘qish',['tasks.'+day+'.fixture']:'1Vazifa sinovi'}))localStorage.setItem('xj.planner.guest.'+key,value)
      return image
    })
    await first.reload()
    await expect(first.getByLabel('Vazifa sinovi',{exact:true})).toBeChecked()
    await first.goto('/kundalik')
    await first.getByRole('button',{name:'Yangi yozuv'}).click()
    await first.getByLabel('Sarlavha').fill('Tiklash sinovi')
    await first.getByLabel('Asosiy matn').fill('  Kundalik matni  ')
    await expect(first.locator('.editor-top small')).toHaveText('Qurilmaga saqlandi')
    const editor=first.url()
    await login(first)
    await first.getByRole('button',{name:/hisobiga ko‘chirish/}).click()
    await expect.poll(()=>rows.size).toBe(6)
    const other=await device()
    await login(other)
    await other.goto('/')
    await expect(other.getByLabel('Vazifa sinovi',{exact:true})).toBeChecked()
    await expect(other.locator('.identity img')).toHaveAttribute('src',avatar)
    await other.goto('/ish')
    await expect(other.getByText('09:15–18:15',{exact:true})).toBeVisible()
    await other.goto('/maqsadlar')
    await expect(other.getByLabel('Kitob o‘qish',{exact:true})).not.toBeChecked()
    await other.getByLabel('Kitob o‘qish',{exact:true}).check()
    await expect.poll(()=>[...rows.values()].find(r=>r.content.title==='goal.fixture')?.content.body).toBe('1Kitob o‘qish')
    await other.goto(editor)
    await expect(other.getByLabel('Asosiy matn')).toHaveValue('  Kundalik matni  ')
    await first.goto('/maqsadlar')
    await expect(first.getByLabel('Kitob o‘qish',{exact:true})).toBeChecked()
    // A committed update whose response is lost must not erase a newer edit.
    const note=()=>[...rows.values()].find(r=>r.kind==='journal')!
    loseResponse=true
    await other.getByLabel('Asosiy matn').fill('Birinchi tahrir')
    await expect.poll(()=>note().content.body).toBe('Birinchi tahrir')
    await other.getByLabel('Asosiy matn').fill('Keyingi tahrir')
    await expect.poll(()=>note().content.body,{timeout:15000}).toBe('Keyingi tahrir')
    await expect(other.locator('.editor-top small')).toHaveText('Saqlandi')
    expect(rows.size).toBe(6)
    // A different revision on the other device must keep both documents.
    await other.context().setOffline(true)
    await other.getByLabel('Asosiy matn').fill('Mahalliy tahrir')
    await expect(other.locator('.editor-top small')).toContainText('yuborish kutilmoqda')
    note().revision=crypto.randomUUID()
    note().content.body='Boshqa qurilma'
    await other.context().setOffline(false)
    await expect.poll(()=>[...rows.values()].filter(r=>r.kind==='journal').map(r=>r.content.body).sort(),{timeout:15000})
      .toEqual(['Boshqa qurilma','Mahalliy tahrir'])
    await other.goto('/kalendar?date=2027-01-04&view=day')
    await other.getByRole('checkbox',{name:'Ingliz tili — bajarildi'}).check()
    await expect.poll(()=>[...rows.values()].find(r=>r.content.title==='routine.done.2027-01-04.english')?.content.body).toBe('1')
    await first.goto('/kalendar?date=2027-01-04&view=day')
    await expect(first.getByRole('checkbox',{name:'Ingliz tili — bajarildi'})).toBeChecked()
    await other.goto('/maqsadlar')
    await other.getByLabel('Boshlang‘ich darajani aniqlash',{exact:true}).check()
    await expect.poll(()=>[...rows.values()].find(r=>r.content.title==='goal2027.english.0')?.content.body).toBe('1')
    await first.goto('/maqsadlar')
    await expect(first.getByLabel('Boshlang‘ich darajani aniqlash',{exact:true})).toBeChecked()
  }finally{await Promise.all(contexts.map(c=>c.close()))}
})

test('v1 database and legacy keys survive an interrupted migration and retry', async ({page,context})=>{
  await context.route('**/test-seed',route=>route.fulfill({contentType:'text/html',body:'<title>Fixture</title>'}))
  await page.goto('/test-seed')
  const doc=blank('journal')
  doc.content.title='Avvalgi kundalik'
  await page.evaluate(async old=>{
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{
      const req=indexedDB.open('xj.workspace',1)
      req.onupgradeneeded=()=>req.result.createObjectStore('docs',{keyPath:['owner','id']}).createIndex('owner','owner')
      req.onsuccess=()=>resolve(req.result)
      req.onerror=()=>reject(req.error)
    })
    await new Promise<void>((resolve,reject)=>{
      const tx=db.transaction('docs','readwrite')
      tx.objectStore('docs').add({...old,owner:'guest',revision:crypto.randomUUID(),base:null})
      tx.oncomplete=()=>resolve()
      tx.onerror=()=>reject(tx.error)
    })
    db.close()
    localStorage.setItem('xj.planner.guest.goal.old','0Avvalgi maqsad')
    sessionStorage.setItem('simulate-full','1')
  },doc)
  await context.addInitScript(()=>{
    if(!sessionStorage.getItem('simulate-full'))return
    const add=IDBObjectStore.prototype.add
    IDBObjectStore.prototype.add=function(value,key){
      if(value.kind==='planner')throw new DOMException('Fixture quota','QuotaExceededError')
      return add.call(this,value,key)
    }
  })
  await page.goto('/sozlamalar')
  await expect(page.getByRole('alert')).toContainText('Qurilma bazasini')
  expect(await page.evaluate(()=>localStorage.getItem('xj.planner.guest.goal.old'))).toBe('0Avvalgi maqsad')
  await page.evaluate(()=>sessionStorage.removeItem('simulate-full'))
  await page.goto('/maqsadlar')
  await expect(page.getByLabel('Avvalgi maqsad',{exact:true})).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Avvalgi maqsad',{exact:true})).toHaveCount(1)
  await page.goto('/kundalik')
  await expect(page.getByText('Avvalgi kundalik',{exact:true})).toBeVisible()
})
