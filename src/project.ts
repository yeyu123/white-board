import { convertToExcalidrawElements } from '@excalidraw/excalidraw'
import type {
  BinaryFiles,
  ExcalidrawImperativeAPI,
} from '@excalidraw/excalidraw/types'
import Dexie from 'dexie'
import { defaults, type Settings } from './recorder'

export type Page = {
  id: string
  cue?: number
  view?: { x: number; y: number; scale: number; ratio: string }
  elements: ReturnType<ExcalidrawImperativeAPI['getSceneElements']>
  files: BinaryFiles
}
export type Project = {
  repository?: string
  name: string
  settings: Settings
  pages: Page[]
  index: number
}
const db = new Dexie('BoardCast')
db.version(1).stores({ projects: 'key' })
export const projects = db.table<Project & { key: string }>('projects')
export const emptyPage = (): Page => ({
  id: crypto.randomUUID(),
  elements: [],
  files: {},
})
export const icons = [
  `<path fill="#ffdb57" d="M59 110C58 92 35 87 38 59C41 12 113 11 120 55C126 85 101 91 99 109Z"/>
<path stroke="#fff5bb" stroke-width="7" d="M52 60Q54 43 70 40"/>
<path d="M72 107L65 73L79 82L93 72L85 107M72 133Q80 143 88 133"/>
<path fill="#b7b6d9" d="M59 110L100 108L98 128L62 131ZM62 120L98 117"/>
<path d="M78 12V2M37 25L27 13M20 60L6 57M30 94L18 101M122 26L132 12M137 58L153 53M129 91L142 98"/>`,
  `<path fill="#86dabe" d="M24 92L90 75L144 102L76 133L21 112Q11 101 24 92Z"/>
<path fill="#fff" d="M77 115L143 87L141 102L77 132Q69 124 77 115Z"/>
<path fill="#ffcd67" d="M32 68L91 50L145 79L74 108L28 89Q18 74 32 68Z"/>
<path fill="#fff" d="M71 91L145 63L145 79L74 108Q66 103 71 91Z"/>
<path fill="#99baff" d="M16 49L87 20L142 41L71 73L69 90L16 68Q8 60 16 49Z"/>
<path fill="#fff" d="M70 73L141 41L141 59L69 90Q61 82 70 73Z"/>
<path d="M17 51L70 73M54 49L91 33" />
<path fill="#ff8268" d="M99 69L113 63L114 89L105 85L98 98Z"/>`,
  `<path fill="#b29aff" d="M8 62L149 12L108 128L71 93L48 118L43 84Z"/>
<path fill="#ece6ff" d="M43 84L149 12L60 90L48 118Z"/>
<path d="M60 90L73 95M27 102L15 114M72 119L52 141M31 128L24 136"/>
<path fill="#fada5c" d="M44 9L48 22L61 27L48 31L44 45L39 31L27 27L39 22Z"/>`,
]
export const underline =
  '<path stroke="none" fill="#ffdd64" d="M1 24Q76 8 360 5L353 12L390 13L381 21L395 24Q173 26 8 44L20 33L0 36Z"/>'
export const accent =
  '<path stroke="#8060ee" stroke-width="8" d="M9 40L13 12M25 45L46 15M38 56L66 46"/>'
const arrow =
  '<path stroke-width="4" stroke-dasharray="9 12" d="M46 10Q-12 66 52 113"/><path stroke-width="4" d="M24 109L54 117L52 87"/>'

async function artwork(body: string, w: number, h: number) {
  const data =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    w * 2 +
    '" height="' +
    h * 2 +
    '" viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '"><g stroke="#282535" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
    body +
    '</g></svg>'
  const img = new Image()
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(data)
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = w * 2
  canvas.height = h * 2
  canvas.getContext('2d')!.drawImage(img, 0, 0)
  return canvas.toDataURL()
}
export function pageBuilder(cue?: number) {
  const page = emptyPage()
  if (cue) page.cue = cue
  const parts: NonNullable<Parameters<typeof convertToExcalidrawElements>[0]> =
    []
  async function add(
    body: string,
    x: number,
    y: number,
    width: number,
    height: number,
  ) {
    image(await artwork(body, width, height), x, y, width, height)
  }
  function image(
    dataURL: string,
    x: number,
    y: number,
    width: number,
    height: number,
  ) {
    const id = crypto.randomUUID()
    page.files[id] = {
      id,
      dataURL,
      mimeType: 'image/png',
      created: Date.now(),
    } as BinaryFiles[string]
    parts.push({
      type: 'image',
      fileId: id as BinaryFiles[string]['id'],
      x,
      y,
      width,
      height,
      status: 'saved',
    })
  }
  function text(
    text: string,
    x: number,
    y: number,
    fontSize: number,
    strokeColor = '#191925',
    fontFamily = 5,
  ) {
    parts.push({ type: 'text', x, y, text, fontSize, strokeColor, fontFamily })
  }
  function finish() {
    page.elements = convertToExcalidrawElements(parts)
    return page
  }
  return { add, text, image, finish }
}
export async function demo(): Promise<Project> {
  const { add, text, finish } = pageBuilder()
  await add(underline, 380, 139, 395, 48)
  await add(accent, 775, 42, 80, 66)
  text('如何构建知识体系？', 94, 81, 82)
  const rows = [
    ['收集信息', '记录有价值的灵感和素材'],
    ['整理归纳', '建立知识之间的连接'],
    ['输出实践', '用分享和行动加深理解'],
  ]
  for (const [i, row] of rows.entries()) {
    const y = 294 + i * 246
    await add(icons[i], 96, y, 160, 150)
    text(row[0], 322, y - 6, 62)
    text(row[1], 324, y + 88, 39, '#5c6070', 2)
    if (i !== 2) await add(arrow, 112, y + 147, 60, 150)
  }
  return {
    name: '我的知识分享',
    settings: defaults,
    pages: [finish()],
    index: 0,
  }
}
