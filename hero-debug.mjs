import { chromium } from 'playwright'
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
await page.goto('http://localhost:8443/', { waitUntil: 'domcontentloaded' })
await page.evaluate(() => {
  localStorage.removeItem('tm_lang')
  localStorage.setItem('tm_intro_seen', '1')
  document.cookie = 'tm_lang=; max-age=0; path=/'
})
await page.reload({ waitUntil: 'domcontentloaded' })
await page.waitForTimeout(2500)
const shot = async (name) => {
  await page.screenshot({ path: `hero-${name}.png` })
  const info = await page.evaluate(() => {
    const q = (s) => document.querySelector(s)
    const box = (el) => {
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
    }
    const globe = q('[data-tm-hero] .hero-cue-top')
    return {
      htmlLang: document.documentElement.lang,
      htmlDir: document.documentElement.dir,
      hero: box(q('[data-tm-hero]')),
      globe: box(globe),
      globeTransform: globe ? getComputedStyle(globe).transform : null,
      h1: box(q('[data-tm-hero] h1')),
      h1Text: q('[data-tm-hero] h1')?.innerText,
      h1Font: q('[data-tm-hero] h1') ? getComputedStyle(q('[data-tm-hero] h1')).fontFamily : null,
      p: box(q('[data-tm-hero] p')),
      buttons: [...document.querySelectorAll('[data-tm-hero] button, [data-tm-hero] a')].slice(-4).map((e) => ({ t: e.textContent?.trim().slice(0, 30), b: box(e) })),
      bodyScrollWidth: document.body.scrollWidth,
      viewportWidth: window.innerWidth,
    }
  })
  console.log(name.toUpperCase(), JSON.stringify(info, null, 2))
}
await shot('en')
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find((x) => x.textContent?.trim() === 'AR' && x.getBoundingClientRect().width > 0)
  b?.click()
})
await page.waitForFunction(() => document.querySelector('nav a')?.textContent?.trim() === 'الأدلة▾', null, { timeout: 15000 })
await page.waitForTimeout(1500)
await shot('ar-click')
await page.evaluate(() => { localStorage.setItem('tm_lang', 'ar'); document.cookie = 'tm_lang=ar; path=/; max-age=31536000' })
await page.reload({ waitUntil: 'domcontentloaded' })
await page.waitForFunction(() => document.querySelector('nav a')?.textContent?.trim() === 'الأدلة▾', null, { timeout: 15000 })
await page.waitForTimeout(1000)
await shot('ar-restore')
await browser.close()
