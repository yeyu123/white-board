export const ratios = {
  '3:4': [1080, 1440],
  '9:16': [1080, 1920],
  '16:9': [1920, 1080],
  '1:1': [1080, 1080],
}
export const defaults = {
  ratio: '3:4' as keyof typeof ratios,
  wallpaper: 0,
  image: '',
  padding: 66,
  radius: 30,
  shadow: true,
  avatar: '/avatar.svg',
  showFace: true,
  mirror: true,
  faceSize: 22,
  round: true,
  x: 0.79,
  y: 0.84,
  pointer: '#29c88a',
  fps: 30,
  countdown: true,
  format: 'auto',
}
export type Settings = typeof defaults
export type Dot = { x: number; y: number; t: number }
type Surface = {
  stage: HTMLDivElement
  bg: HTMLImageElement
  face: HTMLImageElement | HTMLVideoElement | null
  settings: Settings
  trail: Dot[]
  laser: boolean
}
function cover(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLVideoElement,
  w: number,
  h: number,
) {
  const [sw, sh] =
    source instanceof HTMLVideoElement
      ? [source.videoWidth, source.videoHeight]
      : [source.naturalWidth, source.naturalHeight]
  if (!sw || !sh) return
  const s = Math.max(w / sw, h / sh)
  ctx.drawImage(source, (w - sw * s) / 2, (h - sh * s) / 2, sw * s, sh * s)
}
export function facePosition(s: Settings) {
  const [w, h] = ratios[s.ratio],
    d = (s.faceSize * Math.min(w, h)) / 100
  return {
    x: Math.max(0, Math.min(w - d, s.x * w - d / 2)),
    y: Math.max(0, Math.min(h - d, s.y * h - d / 2)),
    d,
  }
}
export function drawDots(
  g: CanvasRenderingContext2D,
  trail: Dot[],
  laser: boolean,
  color: string,
) {
  const now = performance.now(),
    { width: w, height: h } = g.canvas
  const end = trail.at(-1)
  if (!end || (!laser && !color)) return
  g.save()
  const r = Math.min(w, h) * 0.016
  g.fillStyle = g.strokeStyle = laser ? '#ff4a57' : color
  if (laser) {
    g.lineCap = 'round'
    trail.forEach((a, i) => {
      const age = (now - a.t) / 450,
        b = trail[i + 1]
      if (age >= 1 || !b) return
      g.globalAlpha = 1 - age
      g.lineWidth = r * 0.9 * (1 - age)
      g.beginPath()
      g.moveTo(w * a.x, h * a.y)
      g.lineTo(w * b.x, h * b.y)
      g.stroke()
    })
  }
  g.globalAlpha = 0.85
  g.beginPath()
  g.arc(end.x * w, end.y * h, laser ? r * 0.65 : r, 0, Math.PI * 2)
  g.fill()
  g.restore()
}
function composite(
  g: CanvasRenderingContext2D,
  { stage, bg, face, settings: s, trail, laser }: Surface,
) {
  const { width: w, height: h } = g.canvas,
    { padding: p, radius: r } = s
  const board = stage.querySelector<HTMLCanvasElement>(
    'canvas.excalidraw__canvas.static',
  )
  if (!board?.width || !board.height) return
  if (s.image.startsWith('#')) {
    g.fillStyle = s.image
    g.fillRect(0, 0, w, h)
  } else cover(g, bg, w, h)
  g.save()
  g.beginPath()
  g.roundRect(p, p, w - p * 2, h - p * 2, r)
  if (s.shadow) {
    g.shadowColor = '#18163633'
    g.shadowBlur = 36
    g.shadowOffsetY = 12
  }
  g.fillStyle = '#fff'
  g.fill()
  g.shadowColor = 'transparent'
  g.clip()
  g.drawImage(board, p, p, w - p * 2, h - p * 2)
  stage
    .querySelectorAll<HTMLCanvasElement>(
      'canvas.excalidraw__canvas:not(.static):not(.interactive)',
    )
    .forEach((layer) => {
      if (layer.width) g.drawImage(layer, p, p, w - p * 2, h - p * 2)
    })
  g.restore()
  if (s.showFace && face) {
    const { x, y, d } = facePosition(s)
    g.save()
    g.translate(x, y)
    g.beginPath()
    g.roundRect(0, 0, d, d, d * (s.round ? 0.5 : 0.18))
    g.lineWidth = 9
    g.strokeStyle = 'white'
    g.stroke()
    g.clip()
    if (s.mirror && face instanceof HTMLVideoElement) {
      g.translate(d, 0)
      g.scale(-1, 1)
    }
    cover(g, face, d, d)
    g.restore()
  }
  drawDots(g, trail, laser, s.pointer)
}
export function startVideo(
  getSurface: () => Surface,
  mic: MediaStream | null,
  finish: (blob: Blob) => void,
  fail: () => void,
) {
  const s = getSurface().settings
  const c = document.createElement('canvas')
  ;[c.width, c.height] = ratios[s.ratio]
  const g = c.getContext('2d', { alpha: false })!
  const mp4 = 'video/mp4;codecs=avc1.420034' + (mic ? ',mp4a.40.2' : '')
  const webm = 'video/webm;codecs=vp9' + (mic ? ',opus' : '')
  const types =
    s.format === 'webm'
      ? [webm, 'video/webm']
      : [mp4, 'video/mp4', webm, 'video/webm']
  const mimeType = types.find((t) => MediaRecorder.isTypeSupported(t))
  if (!mimeType) throw Error('当前浏览器无法录制所选格式')
  composite(g, getSurface())
  const stream = c.captureStream(s.fps)
  mic?.getAudioTracks().forEach((t) => stream.addTrack(t.clone()))
  let timer = 0
  const release = () => {
    clearInterval(timer)
    stream.getTracks().forEach((t) => t.stop())
  }
  try {
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 8000000,
    })
    const parts: Blob[] = []
    let failed = false
    recorder.ondataavailable = (e) => {
      if (e.data.size) parts.push(e.data)
    }
    recorder.onerror = () => {
      failed = true
      release()
      fail()
    }
    recorder.onstop = () => {
      release()
      if (!failed)
        parts.length
          ? finish(new Blob(parts, { type: mimeType.split(';')[0] }))
          : fail()
    }
    recorder.start(1000)
    timer = window.setInterval(() => {
      if (recorder.state === 'recording') composite(g, getSurface())
    }, 1000 / s.fps)
    return recorder
  } catch (e) {
    release()
    throw e
  }
}
