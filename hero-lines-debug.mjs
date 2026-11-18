import { chromium } from 'playwright'
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await page.goto('http://localhost:8443/', { waitUntil: 'domcontentloaded' })
await page.evaluate(() => {
  localStorage.setItem('tm_intro_seen', '1')
  localStorage.setItem('tm_lang', 'ar')
  document.cookie = 'tm_lang=ar; path=/; max-age=31536000'
})
await page.reload({ waitUntil: 'domcontentloaded' })
await page.waitForFunction(() => document.querySelector('nav a')?.textContent?.trim() === 'الأدلة▾', null, { timeout: 15000 })
await page.waitForTimeout(800)
const lines = await page.evaluate(() => {
  const h1 = document.querySelector('[data-tm-hero] h1')
  const text = h1?.textContent ?? ''
  const words = text.split(/\s+/).filter(Boolean)
  const walker = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT)
  const nodes = []
  let n
  while ((n = walker.nextNode())) nodes.push(n)
  const findPos = (word, from) => {
    let offset = from
    for (const node of nodes) {
      const s = node.textContent ?? ''
      const i = s.indexOf(word, offset)
      if (i >= 0) return { node, index: i }
      offset = 0
    }
    return null
  }
  let cursor = 0
  const out = []
  for (const word of words) {
    const pos = findPos(word, cursor)
    if (!pos) continue
    const r = document.createRange()
    r.setStart(pos.node, pos.index)
    r.setEnd(pos.node, pos.index + word.length)
    const rect = r.getBoundingClientRect()
    out.push({ word, y: Math.round(rect.y), x: Math.round(rect.x), w: Math.round(rect.width) })
    cursor = pos.index + word.length
  }
  return out
})
console.log(JSON.stringify(lines, null, 2))
await browser.close()
