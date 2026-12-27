import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

test('direct paths and reloads keep the correct page, query and hash', async ({page}) => {
  test.setTimeout(90000)
  expect(readFileSync('dist/_redirects','utf8').trim()).toMatch(/^\/\*\s+\/index\.html\s+200$/)
  await page.goto('/')
  await expect(page.locator('nav a')).toHaveCount(16)
  const links = await page.locator('nav a').evaluateAll(nodes => nodes.map(n => ({
    path:n.getAttribute('href')!, title:n.getAttribute('aria-label')!
  })))
  for (const {path,title} of [...links,{path:'/psixologiya',title:'Psixologiya'}]) {
    await page.goto((path==='/' ? path : path.toUpperCase()+'/')+'?from=test#content')
    await expect(page).toHaveURL(path+'?from=test#content')
    await expect(page.locator('main h1')).toBeVisible()
    await page.reload()
    await expect(page).toHaveTitle(title+' · Xurramov Journal')
    await expect(page.locator('main h1')).toBeVisible()
  }
})
