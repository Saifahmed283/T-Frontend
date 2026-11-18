import { chromium } from 'playwright'
const browser = await chromium.launch({ headless: true })
for (const size of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1024, height: 768 }]) {
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: 1 })
  await page.goto('http://localhost:8443/', { waitUntil: 'domcontentloaded' })
  await page.evaluate(() => {
    localStorage.setItem('tm_intro_seen', '1')
    localStorage.setItem('tm_lang', 'ar')
    document.cookie = 'tm_lang=ar; path=/; max-age=31536000'
  })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => document.querySelector('nav a')?.textContent?.trim() === 'الأدلة▾', null, { timeout: 15000 })
  await page.waitForTimeout(800)
  const info = await page.evaluate(() => {
    const b = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } }
    const hero = document.querySelector('[data-tm-hero]')
    const h1 = hero?.querySelector('h1')
    const ps = [...(hero?.querySelectorAll('p') ?? [])]
    const btns = [...(hero?.querySelectorAll('button, a') ?? [])].filter((e) => e.closest('[data-tm-hero]'))
    return {
      vw: window.innerWidth,
      scrollW: document.documentElement.scrollWidth,
      hero: b(hero),
      h1: b(h1),
      h1Text: h1?.innerText,
      h1Font: h1 ? getComputedStyle(h1).fontSize + ' / ' + getComputedStyle(h1).lineHeight : null,
      ps: ps.map((p) => ({ t: p.textContent?.trim().slice(0, 45), b: b(p) })),
      btns: btns.map((e) => ({ t: e.textContent?.trim().slice(0, 24), b: b(e) })),
    }
  })
  console.log('SIZE', size.width, JSON.stringify(info, null, 2))
  await page.close()
}
await browser.close()
