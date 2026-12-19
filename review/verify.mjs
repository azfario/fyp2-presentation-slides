import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const url = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4386'
const browser = await chromium.launch({
  channel: 'chrome',
  args: process.env.SOFTWARE_GL ? ['--enable-webgl', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : ['--enable-webgl', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])],
})
const names = ['globe', 'malaysia-total', 'state-totals']
await mkdir('review/globe', { recursive: true })
await mkdir('review/captures', { recursive: true })
const errors = []
const external = []
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
page.on('pageerror', error => errors.push(error.message))
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
await page.route('**/*', route => {
  if (new URL(route.request().url()).origin === url) return route.continue()
  external.push(route.request().url())
  return route.abort()
})

const waitForBuild = async (build) => {
  await page.locator(`main[data-build="${build}"][data-busy="false"]`).waitFor()
  await page.waitForTimeout(180)
}

try {
  await page.goto(url)
  const start = page.getByRole('button', { name: 'Next build' })
  await page.waitForFunction(() => !document.querySelector('.globe-start').disabled)
  const main = page.locator('main')
  assert.equal(await main.getAttribute('data-mode'), '3d', errors.join('\n'))
  await page.evaluate(() => document.fonts.ready)

  const count = page.locator('.copy-national h1')
  const labels = page.locator('.state-marker')
  const labelOpacity = () => labels.evaluateAll(nodes => nodes.map(node => Number(node.style.opacity)))
  const distanceFromMapPosition = async position => {
    const current = await labels.first().boundingBox()
    return Math.hypot(current.x - position.x, current.y - position.y)
  }
  const capture = async (build) => {
    const stem = `0${build}-${names[build - 1]}`
    await page.screenshot({ path: `review/globe/${stem}.png` })
    await page.screenshot({
      path: `review/captures/still-${build}.png`,
      style: '.copy, .navigation, .shade, .title-screen { visibility: hidden !important; }',
    })
  }

  const checkTitle = async () => {
    const heading = page.locator('.project-heading h1')
    assert.equal(await heading.textContent(), 'Lightweight Deep Networks for Flood Segmentation Using Satellite Images')
    assert.equal(await heading.evaluate(el => getComputedStyle(el).fontStyle), 'italic')
    assert.equal(await heading.locator('span').innerText(), 'Lightweight')
    assert.equal(await heading.evaluate(el => getComputedStyle(el).color), 'rgb(255, 255, 255)')
    assert.equal(await heading.locator('span').evaluate(el => getComputedStyle(el).color), 'rgb(40, 201, 255)')
    assert.deepEqual(await page.locator('.presenters small').allTextContents(), ['2319457', '2315419'])
    assert.match(await page.locator('.supervisor').innerText(), /Prof. Dr. Amelia Ritahani Bt. Ismail/)
    assert.equal(await page.locator('.navigation, .shade').count(), 0)
    assert.equal(await start.isEnabled(), true)
    const titleBox = await heading.boundingBox()
    assert.ok(titleBox.x + titleBox.width < (await page.locator('.globe-start').boundingBox()).x)
  }
  await checkTitle()
  assert.deepEqual(await labelOpacity(), [0])
  await capture(1)
  const globe = page.locator('.globe-start')
  const initial = await globe.screenshot()
  await page.waitForTimeout(900)
  assert.ok(!initial.equals(await globe.screenshot()), 'Opening globe should keep spinning')
  assert.equal(await main.getAttribute('data-build'), '1')

  await start.click()
  await page.waitForTimeout(1220)
  await page.keyboard.press('Space')
  assert.equal(await main.getAttribute('data-busy'), 'true')
  assert.equal(await count.locator('em').innerText(), '0')
  assert.equal(await count.evaluate(el => getComputedStyle(el.closest('section')).opacity), '0')
  assert.deepEqual(await labelOpacity(), [0])
  await page.screenshot({ path: 'review/captures/zoom-midpoint.png' })
  await page.keyboard.press('Space')
  await page.waitForFunction(() => {
    const value = document.querySelector('.copy-national em')?.textContent?.replaceAll(',', '')
    return Number(value) > 0 && Number(value) < 8197
  })
  await waitForBuild(2)
  assert.match(await count.innerText(), /8,197/)
  assert.deepEqual(await labelOpacity(), [0])
  const mapPosition = await labels.first().boundingBox()
  await capture(2)

  const values = page.locator('.state-label strong')
  await page.keyboard.down('ArrowRight')
  await page.waitForFunction(() => [...document.querySelectorAll('.state-label strong')].every(n=>n.textContent==='0'))
  assert.equal(await count.locator('em').innerText(), '0')
  assert.match(await page.locator('.copy-national .eyebrow').textContent(), /In 2025 alone/)
  await page.keyboard.down('ArrowRight')
  await page.keyboard.up('ArrowRight')
  await page.waitForFunction(()=> {
    const counts = [...document.querySelectorAll('.state-label strong')].map(n=>Number(n.textContent.replaceAll(',', '')))
    const national = Number(document.querySelector('.copy-national em').textContent.replaceAll(',', ''))
    return counts.length === 1 && counts[0]>0 && counts[0]<558 && national>0 && national<1639
  })
  await page.keyboard.press('Space')
  await page.locator('main[data-paused="true"]').waitFor()
  // Let the R3F frame consuming the last GSAP tick reach the DOM before sampling.
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  const mid=await values.allTextContents()
  await page.waitForTimeout(300)
  assert.deepEqual(await values.allTextContents(),mid)
  await page.keyboard.press('Space')
  await waitForBuild(3)
  assert.deepEqual(await labelOpacity(), [1])
  assert.ok(await distanceFromMapPosition(mapPosition) > 1)
  assert.equal(await count.locator('em').innerText(), '1,639')
  assert.deepEqual(await page.locator('.state-label').allTextContents(), ['Sarawak 558'])
  const copy = await page.locator('.copy').boundingBox()
  for (const label of await page.locator('.state-label').all()) {
    const box = await label.boundingBox()
    assert.ok(box.x >= copy.x + copy.width && box.x + box.width <= 1920 && box.y + box.height <= 1010,
      `State label fits beside the national amount: ${JSON.stringify(box)}`)
  }
  await capture(3)
  const sarawakPosition = await labels.first().boundingBox()
  await page.keyboard.press('r')
  await page.waitForFunction(() => [...document.querySelectorAll('.state-label strong')].every(n=>n.textContent==='0'))
  await waitForBuild(3)
  assert.deepEqual(await values.allTextContents(), ['558'])
  assert.equal(await count.locator('em').innerText(), '1,639')
  assert.ok(await distanceFromMapPosition(sarawakPosition) < 1)
  assert.equal(await page.getByRole('button', { name: 'Next build' }).isEnabled(), true)
  await page.keyboard.press('ArrowLeft')
  await waitForBuild(2)
  assert.deepEqual(await labelOpacity(), [0])
  assert.equal(await count.locator('em').innerText(), '8,197')

  await page.keyboard.press('Space')
  await page.keyboard.press('r')
  await page.waitForTimeout(420)
  assert.equal(await main.getAttribute('data-paused'), 'true')
  assert.equal(await main.getAttribute('data-busy'), 'true')
  assert.ok(await distanceFromMapPosition(mapPosition) > 1)
  await page.keyboard.press('Space')
  await waitForBuild(2)
  assert.ok(await distanceFromMapPosition(mapPosition) < 1)

  await page.getByRole('button', { name: 'Notes' }).click()
  assert.equal(await page.getByRole('dialog').isVisible(), true)
  await page.keyboard.press('ArrowRight')
  assert.equal(await main.getAttribute('data-build'), '2')
  await page.keyboard.press('Escape')
  await page.keyboard.press('f')
  await page.waitForFunction(() => Boolean(document.fullscreenElement))
  await page.keyboard.press('f')
  await page.waitForFunction(() => !document.fullscreenElement)
  await page.keyboard.press('Home')
  await waitForBuild(1)
  await checkTitle()
  await page.keyboard.press('ArrowRight')
  await waitForBuild(2)
  await page.keyboard.press('ArrowRight')
  await waitForBuild(3)
  await page.getByRole('button', { name: 'Restart' }).click()
  await waitForBuild(1)
  await checkTitle()
  assert.deepEqual(errors, [])
  assert.deepEqual(external, [])
  console.log('1920×1080: opening click, midpoint, Malaysia and Sarawak in 2025, map alignment, reverse, pause/replay, fullscreen and local assets passed.')
} finally {
  await browser.close()
}
