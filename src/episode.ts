import qrcode from 'qrcode-generator'
import editorShot from '../examples/editor.png'
import script from '../episodes/boardcast/口播稿.md?raw'
import { accent, icons, pageBuilder, type Project, underline } from './project'
import { defaults } from './recorder'

const purple = '#6943d7',
  gray = '#515364',
  ink = '#232033'
const [main, published] = script
  .replaceAll('\r\n', '\n')
  .split('### 仓库公开后的结尾')
export const cues = main
  .split(/^## /m)
  .slice(1)
  .map((part, i) => {
    const [line, words, action] = part.trim().split('\n\n')
    const [, time, title] = line.split('｜')
    return { number: i + 1, time, title, words, action: action.slice(2) }
  })
export function cueFor(n: number, repo?: string) {
  const cue = cues[n - 1]
  if (n !== 7 || !repo) return cue
  const [words, action] = published.trim().split('\n\n')
  return { ...cue, words, action: action.slice(2) }
}

const spark = (x: number, y: number, k = 1) =>
  `<path fill="#ffd84e" transform="translate(${x} ${y}) scale(${k})" d="M0 -36Q3 -4 30 0Q2 4 0 36Q-3 4 -30 0Q-3 -4 0 -36Z"/>`
const face = `<circle r="87" fill="#ffdbac"/>
<path fill="#34304d" d="M-67 54Q-61 27 -60 -13C-57 -94 50 -94 58 -14Q60 39 70 52Q2 95 -67 54Z"/>
<path fill="#ae99ff" d="M-50 68Q-36 27 0 32Q40 31 49 69Q0 101 -50 68Z"/>
<path fill="#ffdfc2" d="M-46 -6Q-21 -12 0 -42Q12 -7 45 -6L44 12Q42 47 0 52Q-47 50 -46 -6Z"/>
<circle cx="-22" cy="9" r="16"/><circle cx="22" cy="9" r="16"/><path d="M-5 9H5M-22 7V10M22 7V10M-7 33Q0 39 8 33"/>`
const board = `<rect width="444" height="337" x="75" y="42" rx="27" fill="#b69bff"/>
<rect width="444" height="337" x="60" y="26" rx="27" fill="#fff"/>
<path d="M61 82H504"/><circle cx="96" cy="55" r="9" fill="#ff7973"/><circle cx="128" cy="55" r="9" fill="#ffda62"/><circle cx="160" cy="55" r="9" fill="#7bddc3"/>
<g transform="translate(88 117) scale(.88)">${icons[0]}</g>
<path d="M249 145H401M249 185H355M108 291H292M108 326H232" stroke-width="12"/>
<path d="M247 222Q298 213 368 218" stroke="#b596fc" stroke-width="18"/>
<g transform="translate(435 310)">${face}</g>
<g transform="translate(17 290) rotate(-14)"><rect width="133" height="64" rx="19" fill="#ff756e"/><circle cx="34" cy="32" r="14" fill="#fff" stroke="none"/><path d="M63 30H105" stroke="white" stroke-width="11"/></g>
${spark(546, 123, 0.86)}${spark(31, 190, 0.56)}`
const phone = `<rect x="18" y="9" rx="48" width="324" height="566" fill="#302c44"/>
<rect x="31" y="22" rx="35" width="298" height="540" fill="#fff"/>
<path d="M146 45H214M131 539H229" stroke-width="9"/>
<rect x="32" y="78" width="296" height="394" fill="#ac98ed"/>
<rect x="52" y="101" width="256" height="348" rx="12" fill="white" stroke-width="3"/>
<path d="M100 148H262M126 201H234M95 269H263M95 298H237M95 327H192" stroke-width="9"/>
<path d="M174 162V185M164 175L174 185L184 175"/>
<circle cx="233" cy="245" r="13" stroke="none" fill="#27c287"/>
<g transform="translate(253 381) scale(.48)">${face}</g>
<path stroke-width="12" d="M198 436H287"/><path d="M60 503H299" stroke="#d8d6e0" stroke-width="6"/><path d="M60 503H120" stroke="#8364e9" stroke-width="6"/>`
const pointer = (width: number) =>
  `<path stroke="#8066dc" stroke-width="5" d="M${width - 6} 9Q${width / 2} -2 10 38M34 11L9 38L45 43"/>`
const swash = (width: number) =>
  `<g transform="scale(${width / 400} 1)">${underline}</g>`
const bubble = (color: string, w: number, h: number) =>
  `<path fill="${color}" stroke="none" d="M27 1H${w - 29}Q${w - 1} 2 ${w - 1} 30V${h - 29}Q${w - 3} ${h - 2} ${w - 31} ${h - 2}H56L5 ${h - 2}L17 ${h - 30}V27Q17 7 27 1Z"/>`
function sheet(n: number, title: string, published = false) {
  const b = pageBuilder(n)
  const label = [
    '工具分享',
    '一张截图',
    '跟 AI 聊需求',
    '第一版',
    '功能演示',
    '功能演示',
    published ? '开源地址' : '开源计划',
  ][n - 1]
  b.text(label, 70, 46, 37, purple)
  b.text('0' + n + '  /  07', 697, 51, 32, gray, 2)
  if (title)
    b.text(title, 67, 145, Math.min(75, Math.floor(780 / title.length)))
  return b
}
async function cover() {
  const { text, add, finish } = sheet(1, '')
  await add(swash(645), 62, 346, 645, 50)
  text('我用 AI 做了个', 62, 145, 96)
  text('白板录制工具', 62, 255, 106)
  await add(accent, 716, 215, 80, 66)
  await add(board, 140, 447, 592, 421)
  text('这条视频，就用它录。', 67, 965, 50, purple)
  return finish()
}
async function discovery() {
  const { add, text, finish } = sheet(2, '刷视频号时，我停了下来')
  await add(phone, 59, 305, 360, 590)
  for (const [i, label] of ['白板讲解', '绿色指示点', '真人出镜'].entries()) {
    const y = [415, 512, 652][i]
    const x = i === 1 ? 308 : 348
    await add(pointer(475 - x), x, y, 475 - x, 54)
    text(label, 493, y - 18, 55, i === 1 ? '#178060' : ink)
  }
  await add(swash(310), 478, 859, 310, 52)
  text('角落里的水印', 485, 775, 36, gray)
  text('Excalicord', 480, 817, 62, ink, 2)
  text('我也想这样讲。', 69, 990, 54, purple)
  return finish()
}
async function chat() {
  const { text, add, finish } = sheet(3, '我把截图发给了 Codex')
  const prompts = [
    ['先问做法', '这种交互方式的视频怎么实现？'],
    ['再定范围', '先做网页版，跑通了再做客户端。'],
    ['动手试试', '按你给的建议，帮我先生成一版。'],
  ]
  for (const [i, [label, line]] of prompts.entries()) {
    const y = 300 + i * 217
    text('0' + (i + 1) + '   ' + label, 78, y, 37, purple)
    await add(
      bubble(['#edebff', '#ddf8ed', '#fff1bf'][i], 797, 119),
      51,
      y + 58,
      797,
      119,
    )
    text(line, 98, y + 89, 44)
  }
  text('对话节选，略有精简', 74, 1027, 33, gray)
  return finish()
}
async function test() {
  const { add, text, finish } = sheet(4, '第一次试录，脸呢？')
  const before = `<defs><clipPath id="crop"><rect x="26" y="50" width="256" height="119"/></clipPath></defs>
  <rect x="9" y="15" height="284" width="290" rx="28" fill="#fff0ed" stroke="none"/>
  <g clip-path="url(#crop)" transform="translate(0 0)"><g transform="translate(154 173) scale(1.42)">${face}</g></g>
  <path stroke="#ff6757" stroke-dasharray="14 12" d="M17 170H291"/>
  <path stroke="#e74f52" stroke-width="10" d="M136 215L171 250M136 250L171 215"/>`
  await add(before, 71, 312, 310, 310)
  await add(
    `<rect x="9" y="15" height="284" width="290" rx="28" fill="#dcf7ed" stroke="none"/><g transform="translate(155 153) scale(1.26)">${face}</g>`,
    517,
    312,
    310,
    310,
  )
  await add('<path d="M5 34Q46 15 97 30M71 8L97 30L75 55"/>', 396, 448, 107, 62)
  text('只剩半张脸', 99, 642, 50)
  text('完整圆形', 573, 642, 50)
  text('把裁剪范围改对，再录一次。', 70, 806, 55, purple)
  text('用样片检查效果', 70, 960, 43, gray)
  text('白板基于 Excalidraw', 70, 1022, 38, gray)
  return finish()
}
async function studio() {
  const { image, text, finish } = sheet(5, '这是我看到的录制台')
  const img = new Image()
  img.src = editorShot
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth
  canvas.height = img.naturalHeight
  canvas.getContext('2d')!.drawImage(img, 0, 0)
  image(canvas.toDataURL(), 37, 292, 826, 516)
  text('左边写画，右边调背景和比例', 65, 850, 53)
  text('录完，工具栏去哪了？', 65, 982, 46, purple)
  return finish()
}
async function action() {
  const { text, add, finish } = sheet(6, '哪一笔会留下来？')
  await add(
    `<g transform="translate(6 101) rotate(-43)"><rect x="1" y="7" width="100" height="39" rx="14" fill="#fc8580"/><path d="M82 10V45"/><circle cx="57" cy="26" r="7" fill="white"/></g><path stroke="#fa5c59" d="M112 36L132 13M126 47L145 41M100 21L105 6"/>`,
    76,
    359,
    152,
    147,
  )
  text('激光笔', 285, 348, 72)
  text('停一秒，轨迹就消失', 287, 452, 46, gray)
  await add(
    `<path d="M15 133L32 86L112 6L143 37L62 116Z" fill="#ffdb58"/><path d="M15 133L32 86L62 116Z" fill="#ffdfbc"/><path d="M15 133L21 116L30 127Z" fill="#232033"/><path d="M93 25L112 6L143 37L125 55Z" fill="#b99dfc"/><path d="M47 100L107 40"/>`,
    76,
    604,
    152,
    146,
  )
  text('画笔', 285, 596, 72)
  text('画过的线，会留下来', 287, 700, 46, gray)
  await add(
    `<circle cx="112" cy="112" r="106" stroke="#a58beb" stroke-width="5" stroke-dasharray="15 16"/>`,
    51,
    905,
    225,
    225,
  )
  await add(pointer(167), 293, 1001, 167, 56)
  text('人像也能拖动', 288, 912, 44, purple)
  return finish()
}
export function repositoryUrl(value: string) {
  const match = value
    .trim()
    .match(
      /^(?:https:\/\/github\.com\/)?([a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?)\/([a-z0-9._-]{1,100})\/?$/i,
    )
  const repo = match?.[2].replace(/\.git$/i, '')
  return match && repo && repo !== '.' && repo !== '..'
    ? 'https://github.com/' + match[1] + '/' + repo
    : ''
}
export async function ending(url = '') {
  const { text, image, add, finish } = sheet(7, '', !!url)
  await add(swash(520), 60, 221, 520, 49)
  text('BoardCast', 64, 130, 105, purple, 2)
  if (url) {
    text('源码在 GitHub 上', 68, 295, 64)
    const qr = qrcode(0, 'M')
    qr.addData(url)
    qr.make()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = (qr.getModuleCount() + 8) * 12
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.translate(48, 48)
    qr.renderTo2dContext(ctx, 12)
    image(canvas.toDataURL(), 248, 396, 404, 404)
    const address = url.slice(8)
    const lines =
      address.length <= 34
        ? [address]
        : [
            address.slice(0, address.lastIndexOf('/') + 1),
            address.slice(address.lastIndexOf('/') + 1),
          ]
    ctx.font = '100px Helvetica, Arial, sans-serif'
    const measure = (line: string) => ctx.measureText(line).width / 100
    lines.forEach((line, i) =>
      text(
        line,
        68,
        812 + 56 * i,
        Math.min(46, Math.floor(754 / Math.max(1, measure(line)))),
        ink,
        2,
      ),
    )
    text('截图识别二维码', 70, 1010, 43, purple)
  } else {
    text('我准备把它开源', 66, 288, 76)
    await add(
      `<g transform="translate(39 26)"><rect x="31" y="16" width="363" height="246" rx="22" fill="#b197fd"/><rect width="371" height="241" rx="22" fill="#f6f2ff"/><path d="M0 50H368"/><circle cx="30" cy="25" r="7" fill="#fe8a7f"/><circle cx="56" cy="25" r="7" fill="#ffda50"/><path stroke-width="16" d="M128 105L75 149L128 192M242 105L295 149L242 192M199 87L163 209" stroke="#784ce5"/></g>${spark(444, 63, 0.88)}${spark(28, 230, 0.67)}`,
      205,
      461,
      483,
      312,
    )
    text('源码将发布到 GitHub', 68, 849, 58)
    text('你最想用它讲什么？', 68, 945, 46, purple)
  }
  return finish()
}
export async function episode(): Promise<Project> {
  return {
    name: '我用 AI 做了个白板录制工具',
    settings: { ...defaults },
    pages: await Promise.all([
      cover(),
      discovery(),
      chat(),
      test(),
      studio(),
      action(),
      ending(),
    ]),
    index: 0,
  }
}
