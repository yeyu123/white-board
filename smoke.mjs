import assert from 'node:assert/strict'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
  ],
})
const p = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
})
p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 220)))
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 170))
})
p.on('response', (r) => {
  if (r.status() >= 400) console.log(r.status(), r.url().slice(0, 140))
})
p.setDefaultTimeout(6500)
try {
  await p.goto('http://127.0.0.1:5173')
  await p.waitForTimeout(2300)
  await p.locator('canvas.static').waitFor()
  console.log((await p.locator('body').innerText()).slice(0, 380))
  const btn = (title) => p.getByTitle(title, { exact: true }).click()
  const click = (name) => p.getByRole('button', { name, exact: true }).click()
  if (process.argv.includes('--demo')) {
    await p.screenshot({ path: 'examples/editor.png', scale: 'css' })
    await click('录制')
    await p.locator('button[role=switch]').click()
    await click('开始录制')
    await p.waitForTimeout(1150)
    const box = await p.locator('.paper').boundingBox()
    let from = [65, 155]
    async function glide(x, y, n) {
      const [x0, y0] = from
      for (let i = 1; i <= n; i++) {
        const t = (1 - Math.cos((i / n) * Math.PI)) / 2
        await p.mouse.move(
          box.x + (box.width * (x0 + t * (x - x0))) / 900,
          box.y + (box.height * (y0 + t * (y - y0))) / 1242,
        )
        await p.waitForTimeout(13)
      }
      from = [x, y]
    }
    await glide(770, 190, 38)
    await glide(321, 363, 23)
    for (const row of [363, 609, 855]) {
      await glide(570, row, 25)
      await p.waitForTimeout(530)
      if (row !== 855) await glide(320, row + 246, 20)
    }
    await btn('画笔 (P)')
    await p.locator('.ink input').fill('#7053ec')
    from = [321, 881]
    await glide(...from, 1)
    await p.mouse.down()
    await glide(578, 878, 26)
    await p.mouse.up()
    await p.mouse.move(1100, 200)
    await p.waitForTimeout(1400)
    await click('结束录制')
    const download = p.waitForEvent('download')
    await p.locator('.dialog a').click()
    await (await download).saveAs('examples/BoardCast.mp4')
  } else {
    const hash = () =>
      p.locator('canvas.static').evaluate((c) => c.toDataURL().length)
    await btn('新建空白页')
    await p.waitForTimeout(400)
    const empty = await hash()
    await btn('画笔 (P)')
    const b = await p.locator('.paper').boundingBox()
    await p.mouse.move(b.x + 50, b.y + 50)
    await p.mouse.down()
    await p.mouse.move(b.x + 240, b.y + 140, { steps: 12 })
    await p.mouse.up()
    await p.waitForTimeout(250)
    const stroke = await hash()
    await btn('撤销')
    await p.waitForTimeout(300)
    const undone = await hash()
    await btn('重做')
    await p.waitForTimeout(600)
    assert.notEqual(empty, stroke)
    assert.equal(empty, undone)
    assert.equal(stroke, await hash())
    await btn('放大')
    await p.waitForTimeout(650)
    await p.reload()
    await p.waitForTimeout(1300)
    console.log(
      'after reload',
      await hash(),
      await p.locator('.counter').textContent(),
    )
    await btn('上一页')
    await p.waitForTimeout(700)
    await btn('下一页')
    await p.waitForTimeout(400)
    assert.equal(await p.getByTitle('重置视图').innerText(), '120%')
    await btn('上一页')
    await btn('开启麦克风')
    await btn('开启摄像头')
    await p.getByTitle('关闭摄像头').waitFor()
    await p.getByTitle('关闭麦克风').waitFor()
    console.log(
      await p
        .locator('header')
        .innerHTML()
        .then((x) => [...x.matchAll(/title="(.*?)"/g)].map((a) => a[1])),
    )
    console.log(await p.locator('.toast').allTextContents())
    await click('录制')
    await p.locator('button[role=switch]').click()
    await click('开始录制')
    await p.waitForTimeout(1000)
    await btn('画笔 (P)')
    const box = await p.locator('.stage').boundingBox()
    await p.mouse.move(box.x + 90, box.y + 140)
    await p.mouse.down()
    await p.mouse.move(box.x + 320, box.y + 240, { steps: 28 })
    await p.mouse.up()
    await p.waitForTimeout(400)

    await click('暂停')
    await click('继续')
    await btn('新建空白页')
    await p.waitForTimeout(500)
    await btn('上一页')
    await p.waitForTimeout(780)
    await click('结束录制')
    await p.locator('.dialog video').waitFor()
    const download = p.waitForEvent('download')
    await p.locator('.dialog a').click()
    const target = join(tmpdir(), 'boardcast-test-' + Date.now() + '.mp4')
    await (await download).saveAs(target)
    console.log('downloaded', target)
  }
} finally {
  await browser.close()
}
