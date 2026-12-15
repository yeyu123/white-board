import React, { useState, useEffect, useRef, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Excalidraw,
  CaptureUpdateAction,
  convertToExcalidrawElements,
  getSceneVersion,
} from '@excalidraw/excalidraw'
import type {
  ExcalidrawImperativeAPI as API,
  AppState,
} from '@excalidraw/excalidraw/types'
import {
  Cloud,
  BookOpen,
  SlidersHorizontal,
  Pencil,
  Mic,
  MicOff,
  Video,
  VideoOff,
  Play,
  MonitorPlay,
  Square,
  Pause,
  ArrowUpRight,
  MousePointer2,
  Hand,
  Type,
  PencilLine,
  Eraser,
  Image,
  Undo2,
  Redo2,
  Minus,
  Plus,
  Scan,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Download,
  X,
  Pointer,
  PanelRightClose,
  PanelRightOpen,
  Circle,
  Copy,
  LogOut,
  ChevronDown,
} from 'lucide-react'
import '@excalidraw/excalidraw/index.css'
import './style.css'
import Inspector, { uploadPhoto } from './Inspector'
import { useDevice } from './devices'
import { wallpapers } from './backdrops'
import {
  facePosition,
  ratios,
  drawDots,
  startVideo,
  type Dot,
  type Settings,
} from './recorder'
import { demo, emptyPage, projects, type Project, type Page } from './project'

import { episode, ending } from './episode'
import { Prompt } from './Prompt'

const sharing =
  new URLSearchParams(location.search).get('episode') === 'boardcast'
const projectKey = sharing ? 'episode-boardcast' : 'default'
const tools = [
  ['selection', MousePointer2, '选择 (V)'],
  ['hand', Hand, '移动画布 (H)'],
  ['freedraw', PencilLine, '画笔 (P)'],
  ['eraser', Eraser, '橡皮擦 (E)'],
  ['text', Type, '文字 (T)'],
  ['rectangle', Square, '矩形 (R)'],
  ['ellipse', Circle, '椭圆 (O)'],
  ['arrow', ArrowUpRight, '箭头 (A)'],
  ['image', Image, '插入图片'],
  ['laser', Pointer, '激光笔'],
] as const
type Tool = (typeof tools)[number][0]
function frame(width: number, height: number, view?: Page['view']) {
  const z = Math.min(
    10,
    Math.max(0.05, Math.min(width / 900, height / 1160) * (view?.scale ?? 1)),
  )
  return {
    zoom: { value: z as AppState['zoom']['value'] },
    scrollX: width / z / 2 - (view?.x ?? 450),
    scrollY: height / z / 2 - (view?.y ?? 580),
  }
}
function App({ project }: { project: Project }) {
  const [name, rename] = useState(project.name),
    [editing, edit] = useState(false)
  const [s, set] = useState(project.settings)
  const patch = (changes: Partial<Settings>) =>
    set((prev) => ({ ...prev, ...changes }))
  const [tab, setTab] = useState(0),
    [collapsed, collapse] = useState(innerWidth < 840)
  const [show, present] = useState(false),
    [saved, save] = useState('已保存')
  const [index, go] = useState(project.index),
    [pages, setPages] = useState(project.pages)
  const page = pages[index]
  const [repository, setRepository] = useState(project.repository || '')
  const [notes, setNotes] = useState(sharing)
  async function applyEnding(url: string) {
    const target = pages.findIndex((p) => p.cue === 7)
    if (
      target !== -1 &&
      !confirm('会重新生成片尾，替换该页的手动修改。继续吗？')
    )
      return
    const slide = await ending(url)
    const next = pages.slice()
    const at = target === -1 ? pages.length : target
    next[at] = slide
    setRepository(url)
    setPages(next)
    attach(undefined)
    select('selection')
    go(at)
  }
  const [api, attach] = useState<API>(),
    [tool, select] = useState<string>('selection'),
    [zoom, setZoom] = useState(100)
  const [color, setColor] = useState('#1e1e1e')
  const [toast, message] = useState(''),
    toastTimer = useRef(0)
  function notify(str: string) {
    message(str)
    clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => message(''), 3500)
  }
  const camera = useDevice('video', notify, () => patch({ showFace: true })),
    mic = useDevice('audio', notify)
  const stage = useRef<HTMLDivElement>(null),
    workspace = useRef<HTMLDivElement>(null),
    bg = useRef<HTMLImageElement>(null),
    face = useRef<HTMLDivElement>(null)
  const dots = useRef<HTMLCanvasElement>(null),
    trail = useRef<Dot[]>([])
  const video = useRef<HTMLVideoElement>(null)
  const [size, resize] = useState([0, 0])
  const [w, h] = ratios[s.ratio],
    scale = Math.min(size[0] / w, size[1] / h)
  const [bw, bh] = [(w - 2 * s.padding) * scale, (h - 2 * s.padding) * scale]
  const fit = frame(bw || 1, bh || 1)
  const viewport = frame(
    bw || 1,
    bh || 1,
    page.view?.ratio === s.ratio ? page.view : undefined,
  )
  const { x, y, d } = facePosition(s)
  const [status, record] = useState<
    'ready' | 'count' | 'recording' | 'paused' | 'ending'
  >('ready')
  const busy = status !== 'ready',
    focus = show || busy
  const [count, tick] = useState(3),
    [time, clock] = useState(0)
  const recorder = useRef<MediaRecorder | null>(null),
    [clip, preview] = useState<{ url: string; ext: string }>()
  const laser = tool === 'laser'
  const current = useRef({ s, laser })
  current.current = { s, laser }
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([e]) =>
      resize([e.contentRect.width, e.contentRect.height]),
    )
    observer.observe(workspace.current!)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (video.current) video.current.srcObject = camera.stream
  }, [camera.stream, s.showFace])
  const dirty = useRef(0)
  const latest = useRef(project)
  latest.current = { name, settings: s, pages, index, repository }
  function schedule() {
    clearTimeout(dirty.current)
    save('保存中')
    dirty.current = window.setTimeout(persist, 400)
  }
  function persist() {
    projects
      .put({ ...latest.current, key: projectKey })
      .then(() => save('已保存'))
      .catch(() => save('保存失败'))
  }
  useEffect(schedule, [s, name, index, pages])
  useEffect(() => {
    const flush = () => {
      if (document.hidden) persist()
    }
    document.addEventListener('visibilitychange', flush)
    return () => document.removeEventListener('visibilitychange', flush)
  }, [])
  useEffect(() => {
    if (!api) return
    let revision = getSceneVersion(page.elements)
    return api.onChange((elements, state, files) => {
      if (state.isLoading) return
      const v = getSceneVersion(elements)
      if (v !== revision) {
        revision = v
        page.elements = api.getSceneElements()
        page.files = files
        schedule()
      }
      if (!current.current.laser) select(state.activeTool.type)
      if (
        !bw ||
        Math.abs(state.width - bw) > 1 ||
        Math.abs(state.height - bh) > 1
      )
        return
      const z = state.zoom.value,
        scale = z / fit.zoom.value
      const x = bw / z / 2 - state.scrollX,
        y = bh / z / 2 - state.scrollY
      const old = page.view
      if (
        !old ||
        Math.abs(old.scale - scale) > 0.0001 ||
        Math.abs(old.x - x) > 0.1 ||
        Math.abs(old.y - y) > 0.1 ||
        old.ratio !== s.ratio
      ) {
        page.view = { x, y, scale, ratio: s.ratio }
        schedule()
      }
      setZoom(Math.round(scale * 100))
    })
  }, [api, page, bw, bh])
  useLayoutEffect(() => {
    if (!api || !bw) return
    api.refresh()
    api.updateScene({ appState: viewport })
  }, [api, bw, bh])
  // The stage can move without resizing when the inspector opens or recording starts.
  useLayoutEffect(() => {
    const request = requestAnimationFrame(() => api?.refresh())
    return () => cancelAnimationFrame(request)
  }, [api, focus, collapsed, size])

  function magnify(factor: number) {
    if (!api) return
    if (factor === 0) {
      api.updateScene({ appState: fit })
      return
    }
    const { scrollX, scrollY, zoom } = api.getAppState()
    const z = Math.min(10, Math.max(0.05, zoom.value * factor))
    const delta = (1 / z - 1 / zoom.value) / 2
    api.updateScene({
      appState: {
        zoom: { value: z as AppState['zoom']['value'] },
        scrollX: scrollX + bw * delta,
        scrollY: scrollY + bh * delta,
      },
    })
  }
  function choose(id: Tool) {
    if (!api) return
    if (id === 'image') {
      uploadPhoto((dataURL) => {
        const fileId = crypto.randomUUID()
        const img = new window.Image()
        img.onload = () => {
          const { scrollX, scrollY, zoom } = api.getAppState()
          const scale =
            (0.56 * Math.min(bw / img.width, bh / img.height)) / zoom.value
          const width = img.width * scale,
            height = img.height * scale
          api.addFiles([
            {
              id: fileId,
              dataURL,
              created: Date.now(),
              mimeType: 'image/webp',
            } as Parameters<API['addFiles']>[0][number],
          ])
          const extra = convertToExcalidrawElements([
            {
              type: 'image',
              width,
              height,
              fileId: fileId as never,
              status: 'saved',
              x: (bw / zoom.value - width) / 2 - scrollX,
              y: (bh / zoom.value - height) / 2 - scrollY,
            },
          ])
          api.updateScene({
            elements: [...api.getSceneElements(), ...extra],
            captureUpdate: CaptureUpdateAction.IMMEDIATELY,
          })
          page.files = api.getFiles()
          schedule()
          choose('selection')
        }
        img.src = dataURL
      })
      return
    }
    current.current.laser = id === 'laser'
    select(id)
    api.setActiveTool({ type: id === 'laser' ? 'selection' : id })
    api.updateScene({ appState: { currentItemStrokeColor: color } })
  }
  function history(redo: boolean) {
    const target = stage.current?.querySelector('.excalidraw')
    target?.dispatchEvent(
      new KeyboardEvent('keydown', {
        bubbles: true,
        key: 'z',
        code: 'KeyZ',
        metaKey: true,
        ctrlKey: true,
        shiftKey: redo,
      }),
    )
  }
  function turn(n: number) {
    if (n === index || n < 0 || n >= pages.length) return
    attach(undefined)
    select('selection')
    go(n)
  }
  function insert(copy = false) {
    const all = pages.slice()
    const blank = emptyPage()
    all.splice(
      index + 1,
      0,
      copy ? { ...structuredClone(page), id: blank.id } : blank,
    )
    setPages(all)
    attach(undefined)
    select('selection')
    go(index + 1)
  }
  function remove() {
    if (!confirm(pages.length === 1 ? '清空当前白板？' : '删除当前页？')) return
    setPages(
      pages.length === 1 ? [emptyPage()] : pages.filter((a) => a !== page),
    )
    attach(undefined)
    select('selection')
    go(Math.max(0, index - 1))
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.target as HTMLElement).closest(
          'input,textarea,select,[contenteditable="true"]',
        )
      )
        return
      if (e.key === 'Escape') {
        if (status === 'count') record('ready')
        present(false)
        if (laser) choose('selection')
      }
      if (focus && ['ArrowRight', 'ArrowLeft'].includes(e.key)) {
        e.preventDefault()
        e.stopPropagation()
      }
      if (e.key === 'PageDown' || (focus && e.key === 'ArrowRight'))
        turn(index + 1)
      if (e.key === 'PageUp' || (focus && e.key === 'ArrowLeft'))
        turn(index - 1)
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  })
  useEffect(() => {
    let handle = 0,
      hasDots = false
    function draw() {
      const ctx = dots.current?.getContext('2d')
      if (ctx && (hasDots || trail.current.length)) {
        hasDots = !!trail.current.length
        ctx.clearRect(0, 0, w, h)
        drawDots(ctx, trail.current, laser, s.pointer)
      }
      handle = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(handle)
  }, [s.pointer, w, h, laser])
  function move(e: React.PointerEvent) {
    const box = stage.current!.getBoundingClientRect()
    const x = (e.clientX - box.left) / box.width,
      y = (e.clientY - box.top) / box.height,
      t = performance.now()
    trail.current = trail.current
      .filter((p) => t - p.t < 450)
      .concat({ x, y, t })
    if (face.current?.hasPointerCapture(e.pointerId)) patch({ x, y })
  }
  function begin() {
    if (
      !window.MediaRecorder ||
      !stage.current?.querySelector('canvas.static')
    ) {
      notify('暂时无法录制，请使用最新版 Chrome 或 Edge')
      return
    }
    if (sharing) {
      setNotes(true)
      collapse(innerWidth < 840)
    }
    clock(0)
    tick(s.countdown ? 3 : 0)
    record('count')
  }
  useEffect(() => {
    if (status !== 'count') return
    const timer = setTimeout(
      () => {
        if (count > 0) {
          tick(count - 1)
          return
        }
        const fail = () => {
          record('ready')
          notify('录制失败，请尝试 WebM 格式或降低帧率')
        }
        try {
          recorder.current = startVideo(
            () => ({
              stage: stage.current!,
              bg: bg.current!,
              face: face.current?.querySelector('video,img') || null,
              settings: current.current.s,
              laser: current.current.laser,
              trail: trail.current,
            }),
            mic.stream,
            (blob) => {
              preview({
                url: URL.createObjectURL(blob),
                ext: blob.type.split('/')[1],
              })
              record('ready')
            },
            fail,
          )
          record('recording')
        } catch {
          fail()
        }
      },
      count ? 1000 : 120,
    )
    return () => clearTimeout(timer)
  }, [count, status])
  useEffect(() => {
    if (status !== 'recording') return
    const start = Date.now() - time
    const t = setInterval(() => clock(Date.now() - start), 200)
    return () => clearInterval(t)
  }, [status])
  useEffect(() => {
    if (!busy && !clip) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [busy, clip])
  function pause() {
    if (status === 'paused') {
      recorder.current?.resume()
      record('recording')
    } else {
      recorder.current?.pause()
      record('paused')
    }
  }
  const timer = [time / 60000, (time / 1000) % 60]
    .map((n) => String(Math.floor(n)).padStart(2, '0'))
    .join(':')
  useEffect(() => {
    const exit = () => {
      if (!document.fullscreenElement) present(false)
    }
    document.addEventListener('fullscreenchange', exit)
    return () => document.removeEventListener('fullscreenchange', exit)
  }, [])
  const [menu, open] = useState(false)
  return (
    <div className={'app ' + (focus ? 'focus' : '')}>
      <header>
        <div className="brand">
          <img src="/logo.svg" />
          BoardCast
        </div>
        <div className="project">
          {editing ? (
            <input
              autoFocus
              maxLength={32}
              defaultValue={name}
              onBlur={(e) => {
                rename(e.target.value.trim() || name)
                edit(false)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
              }}
            />
          ) : (
            <button onClick={() => edit(true)}>
              {name}
              <Pencil size={14} />
            </button>
          )}
          <span className="saved">
            <Cloud size={16} />
            {saved}
          </span>
        </div>
        <div className="actions">
          {!focus && (
            <a
              className="episode-link"
              href={sharing ? '/' : '/?episode=boardcast'}
            >
              {sharing ? '返回草稿' : '工具分享'}
            </a>
          )}
          {sharing && (
            <button
              className="episode-toggle"
              title={notes && !collapsed ? '切换设置' : '显示提词'}
              onClick={() => {
                if (focus) {
                  collapse(!collapsed)
                  setNotes(true)
                } else {
                  setNotes(!notes || collapsed)
                  collapse(false)
                }
              }}
            >
              {notes && !collapsed ? (
                focus ? (
                  <X />
                ) : (
                  <SlidersHorizontal />
                )
              ) : (
                <BookOpen />
              )}
              <span>
                {notes && !collapsed ? (focus ? '收起' : '设置') : '提词'}
              </span>
            </button>
          )}
          {!busy ? (
            <>
              <div className="devices">
                <button
                  title={mic.stream ? '关闭麦克风' : '开启麦克风'}
                  className={mic.stream ? 'live' : ''}
                  onClick={mic.toggle}
                >
                  {mic.stream ? <Mic /> : <MicOff />}
                </button>
                <button
                  title={camera.stream ? '关闭摄像头' : '开启摄像头'}
                  className={camera.stream ? 'live' : ''}
                  onClick={camera.toggle}
                >
                  {camera.stream ? <Video /> : <VideoOff />}
                </button>
              </div>
              <button
                className="outline present"
                onClick={() => {
                  if (show && document.fullscreenElement)
                    document.exitFullscreen()
                  else if (!show)
                    document.documentElement
                      .requestFullscreen?.()
                      .catch(() => notify('已进入窗口演示模式'))
                  if (sharing && !show) {
                    setNotes(true)
                    collapse(innerWidth < 840)
                  }
                  present(!show)
                }}
              >
                {show ? <LogOut /> : <MonitorPlay />}
                {show ? '退出演示' : '演示'}
              </button>
              <button
                className="primary"
                disabled={mic.pending || camera.pending}
                onClick={begin}
                title={
                  mic.stream ? '含麦克风声音' : '麦克风已关闭，录制无声视频'
                }
              >
                <i />
                {mic.pending || camera.pending ? '设备准备中' : '开始录制'}
              </button>
            </>
          ) : status === 'count' ? (
            <button className="outline" onClick={() => record('ready')}>
              取消录制
            </button>
          ) : (
            <>
              <span className="elapsed">
                {!mic.stream && <MicOff size={17} />} ● {timer}
              </span>
              <button
                className="outline"
                disabled={status === 'ending'}
                onClick={pause}
              >
                {status === 'paused' ? <Play /> : <Pause />}
                {status === 'paused' ? '继续' : '暂停'}
              </button>
              <button
                className="primary stop"
                disabled={status === 'ending'}
                onClick={() => {
                  record('ending')
                  recorder.current?.stop()
                }}
              >
                <Square fill="white" />
                结束录制
              </button>
            </>
          )}
        </div>
      </header>
      <main>
        <div className="work">
          {!focus && (
            <button
              className="collapse"
              title={collapsed ? '展开设置' : '收起设置'}
              onClick={() => collapse(!collapsed)}
            >
              {collapsed ? <PanelRightOpen /> : <PanelRightClose />}
            </button>
          )}
          <div className="space" ref={workspace}>
            <div
              className="stage"
              ref={stage}
              style={{
                width: w * scale,
                height: h * scale,
                background: s.image.startsWith('#') ? s.image : '',
              }}
              onPointerMove={move}
              onPointerLeave={() => (trail.current = [])}
            >
              <img
                className="background"
                ref={bg}
                hidden={s.image.startsWith('#')}
                src={
                  wallpapers[s.wallpaper] ||
                  (!s.image.startsWith('#') && s.image) ||
                  wallpapers[0]
                }
                draggable={false}
              />
              <div
                className="paper"
                style={{
                  inset: s.padding * scale,
                  borderRadius: s.radius * scale,
                  boxShadow: s.shadow ? '0 6px 20px #18163633' : '',
                }}
              >
                {!!scale && (
                  <Excalidraw
                    key={page.id}
                    excalidrawAPI={attach}
                    initialData={{
                      elements: page.elements,
                      files: page.files,
                      appState: {
                        ...viewport,
                        viewBackgroundColor: '#ffffff',
                        currentItemFontSize: 48,
                        currentItemStrokeColor: color,
                      },
                    }}
                    langCode="zh-CN"
                    handleKeyboardGlobally={false}
                    autoFocus={false}
                    detectScroll={false}
                  />
                )}
              </div>
              {laser && <div className="laser" />}
              {s.showFace && (
                <div
                  ref={face}
                  title="拖动人像，双击设置"
                  className="face"
                  style={{
                    width: d * scale,
                    height: d * scale,
                    left: x * scale,
                    top: y * scale,
                    borderRadius: s.round ? '50%' : '18%',
                  }}
                  onPointerDown={(e) =>
                    e.currentTarget.setPointerCapture(e.pointerId)
                  }
                  onDoubleClick={() => {
                    if (!focus) setNotes(false)
                    setTab(1)
                    collapse(false)
                  }}
                >
                  {camera.stream ? (
                    <video
                      ref={video}
                      style={{ transform: s.mirror ? 'scaleX(-1)' : '' }}
                      autoPlay
                      playsInline
                      muted
                    />
                  ) : (
                    <img src={s.avatar} draggable={false} />
                  )}
                </div>
              )}
              <canvas ref={dots} className="dots" width={w} height={h} />
              {status === 'count' && !!count && (
                <div className="count">
                  {count}
                  <span>
                    {mic.stream
                      ? '麦克风已开启'
                      : '麦克风已关闭，将录制无声视频'}
                  </span>
                </div>
              )}
            </div>
          </div>
          <div className="floating tools">
            {tools.map(([id, Icon, label]) => (
              <React.Fragment key={id}>
                {['freedraw', 'laser'].includes(id) && <hr />}
                <button
                  title={label}
                  className={tool === id ? 'picked' : ''}
                  onClick={() => choose(id)}
                >
                  <Icon
                    size={20}
                    fill={id === 'selection' ? 'currentColor' : 'none'}
                  />
                </button>
              </React.Fragment>
            ))}
            {['freedraw', 'text', 'rectangle', 'ellipse', 'arrow'].includes(
              tool,
            ) && (
              <label
                className="ink"
                title="画笔颜色"
                style={{ backgroundColor: color }}
              >
                <input
                  type="color"
                  value={color}
                  onChange={(e) => {
                    setColor(e.target.value)
                    api?.updateScene({
                      appState: { currentItemStrokeColor: e.target.value },
                    })
                  }}
                />
              </label>
            )}
          </div>
          <div className="bottom">
            <div className="floating">
              <button title="撤销" onClick={() => history(false)}>
                <Undo2 />
              </button>
              <button title="重做" onClick={() => history(true)}>
                <Redo2 />
              </button>
            </div>
            <div className="floating pages">
              <button
                disabled={!index}
                title="上一页"
                onClick={() => turn(index - 1)}
              >
                <ChevronLeft />
              </button>
              <button className="counter" onClick={() => open(!menu)}>
                {index + 1} <span>/</span> {pages.length}
                <ChevronDown size={14} />
              </button>
              <button
                disabled={index === pages.length - 1}
                title="下一页"
                onClick={() => turn(index + 1)}
              >
                <ChevronRight />
              </button>
              <hr />
              <button title="新建空白页" onClick={() => insert()}>
                <Plus />
              </button>
              {menu && (
                <div className="floating menu" onClick={() => open(false)}>
                  <button onClick={() => insert(true)}>
                    <Copy />
                    复制本页
                  </button>
                  <button onClick={remove}>
                    <Trash2 />
                    {pages.length === 1 ? '清空白板' : '删除本页'}
                  </button>
                </div>
              )}
            </div>
            <div className="floating zoom">
              <button title="缩小" onClick={() => magnify(1 / 1.2)}>
                <Minus />
              </button>
              <button title="重置视图" onClick={() => magnify(0)}>
                {zoom}%
              </button>
              <button title="放大" onClick={() => magnify(1.2)}>
                <Plus />
              </button>
              <hr />
              <button title="适应画面" onClick={() => magnify(0)}>
                <Scan />
              </button>
            </div>
          </div>
          {toast && <div className="toast">{toast}</div>}
        </div>
        {sharing && notes && !collapsed && (
          <Prompt
            {...{ pages, index, repository, applyEnding, turn, focus }}
            hide={() => collapse(true)}
          />
        )}
        {!focus && !collapsed && !notes && (
          <Inspector {...{ camera, mic, tab, setTab, s, patch }} />
        )}
      </main>
      {clip && (
        <div className="modal">
          <div className="dialog">
            <h3>
              录制预览
              <button
                title="关闭预览"
                onClick={() => {
                  if (confirm('关闭后将释放视频，请确认已下载。')) {
                    URL.revokeObjectURL(clip.url)
                    preview(undefined)
                  }
                }}
              >
                <X />
              </button>
            </h3>
            <video playsInline controls src={clip.url} />
            <a
              className="primary"
              href={clip.url}
              download={name + '-' + Date.now() + '.' + clip.ext}
            >
              <Download size={18} />
              下载视频 · {clip.ext.toUpperCase()}
            </a>
          </div>
        </div>
      )}
    </div>
  )
}
const root = createRoot(document.getElementById('root')!)
async function boot() {
  const project =
    (await projects.get(projectKey).catch(() => undefined)) ??
    (await (sharing ? episode() : demo()))
  root.render(<App project={project} />)
}
boot().catch((error) => {
  console.error(error)
  root.render(<p>加载失败，请刷新页面重试。</p>)
})
