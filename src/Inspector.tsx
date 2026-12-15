import { useState, type ReactNode } from 'react'
import {
  Check,
  Plus,
  SlidersHorizontal,
  UserRound,
  Video,
  ImagePlus,
  Camera,
  Mic,
  MonitorPlay,
  MousePointer2,
  Scan,
} from 'lucide-react'
import { wallpapers } from './backdrops'
import { ratios, type Settings } from './recorder'

export function Slider({
  label,
  value,
  min,
  max,
  change,
  unit = 'px',
}: {
  label: string
  value: number
  min: number
  max: number
  change: (v: number) => void
  unit?: string
}) {
  return (
    <label className="slider">
      {label}
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        style={{
          background:
            'linear-gradient(to right, var(--primary) ' +
            ((value - min) * 100) / (max - min) +
            '%,#e9eaf0 0)',
        }}
        onChange={(e) => change(+e.target.value)}
      />
      <span>
        {value} {unit}
      </span>
    </label>
  )
}
export function Toggle({
  label,
  checked,
  change,
}: {
  label: string
  checked: boolean
  change: (on: boolean) => void
}) {
  return (
    <button
      className="toggle"
      role="switch"
      aria-checked={checked}
      onClick={() => change(!checked)}
    >
      {label}
      <i />
    </button>
  )
}
export function uploadPhoto(cb: (url: string) => void) {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/png,image/jpeg,image/webp'
  input.onchange = async () => {
    const file = input.files?.[0]
    if (!file) return
    try {
      const img = await createImageBitmap(file)
      const scale = Math.min(1, 2400 / Math.max(img.width, img.height)),
        c = document.createElement('canvas')
      c.width = img.width * scale
      c.height = img.height * scale
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      img.close()
      cb(c.toDataURL('image/webp', 0.94))
    } catch {
      alert('无法读取图片，请选择 PNG、JPG 或 WebP 图片')
    }
  }
  input.click()
}
export type Device = {
  pending: boolean
  stream: MediaStream | null
  devices: MediaDeviceInfo[]
  select: (id: string) => void
  toggle: () => void
}
function DeviceSelect({
  device,
  children,
}: {
  device: Device
  children: ReactNode
}) {
  return (
    <div className="device">
      <button onClick={device.toggle}>
        {children}
        <strong>{device.stream ? '关闭' : '开启'}</strong>
      </button>
      {device.stream && (
        <select
          aria-label="切换设备"
          value={device.stream.getTracks()[0]?.getSettings().deviceId}
          onChange={(e) => device.select(e.target.value)}
        >
          {device.devices.map((d, i) => (
            <option key={d.deviceId} value={d.deviceId}>
              {d.label || '设备 ' + (i + 1)}
            </option>
          ))}
        </select>
      )}
    </div>
  )
}
export default function Inspector({
  s,
  patch,
  camera,
  mic,
  tab,
  setTab,
}: {
  s: Settings
  patch: (a: Partial<Settings>) => void
  camera: Device
  mic: Device
  tab: number
  setTab: (i: number) => void
}) {
  const [solid, setSolid] = useState(false)
  const backgrounds = solid
    ? [
        '#eeecff',
        '#d5f4f3',
        '#fef0b8',
        '#ffe2d7',
        '#ffd6e2',
        '#bed6ff',
        '#a6b1eb',
        '#7458e6',
        '#2d2e39',
        '#f0efed',
        '#ffffff',
      ]
    : wallpapers
  const colors = ['#29c88a', '#f85e68', '#ffb928', '#4487ff', '#8356f0', '']
  return (
    <aside>
      <div className="tabs">
        {['画面', '人像', '录制'].map((label, i) => {
          const Icon = [SlidersHorizontal, UserRound, Video][i]
          return (
            <button
              key={label}
              className={tab === i ? 'active' : ''}
              onClick={() => setTab(i)}
            >
              <Icon size={17} />
              {label}
            </button>
          )
        })}
      </div>
      <div className="scroller">
        {tab === 0 ? (
          <>
            <section>
              <h3>
                画面比例<small>{ratios[s.ratio].join(' × ')}</small>
              </h3>
              <div className="four">
                {(Object.keys(ratios) as Settings['ratio'][]).map((key) => {
                  const [w, h] = ratios[key]
                  return (
                    <button
                      key={key}
                      className={'ratio ' + (key === s.ratio ? 'chosen' : '')}
                      onClick={() => patch({ ratio: key })}
                    >
                      <i
                        style={{
                          width: (18 * w) / Math.max(w, h),
                          height: (18 * h) / Math.max(w, h),
                        }}
                      />
                      {key}
                    </button>
                  )
                })}
              </div>
            </section>
            <section>
              <h3>
                背景
                <div className="switch">
                  <button
                    className={!solid ? 'on' : ''}
                    onClick={() => setSolid(false)}
                  >
                    图片
                  </button>
                  <button
                    className={solid ? 'on' : ''}
                    onClick={() => setSolid(true)}
                  >
                    纯色
                  </button>
                </div>
              </h3>
              <div className="four wallpapers">
                {backgrounds.map((bg, i) => {
                  const active = solid ? s.image === bg : s.wallpaper === i
                  return (
                    <button
                      key={i}
                      title={(solid ? '纯色' : '背景') + (i + 1)}
                      className={'sample ' + (active ? 'checked' : '')}
                      style={{
                        background: solid
                          ? bg
                          : 'url(' + bg + ') center/100% 100%',
                      }}
                      onClick={() =>
                        patch({
                          wallpaper: solid ? -1 : i,
                          image: solid ? bg : '',
                        })
                      }
                    >
                      {active && (
                        <i>
                          <Check size={12} strokeWidth={3} />
                        </i>
                      )}
                    </button>
                  )
                })}
                {solid ? (
                  <label className="upload" title="自定义颜色">
                    <Plus size={18} />
                    <input
                      type="color"
                      onChange={(e) =>
                        patch({ image: e.target.value, wallpaper: -1 })
                      }
                    />
                  </label>
                ) : (
                  <button
                    title="上传背景图片"
                    className="upload"
                    style={
                      s.wallpaper < 0 && s.image.startsWith('data:')
                        ? { background: 'url(' + s.image + ') center/cover' }
                        : {}
                    }
                    onClick={() =>
                      uploadPhoto((image) => patch({ wallpaper: -1, image }))
                    }
                  >
                    <Plus size={19} />
                  </button>
                )}
              </div>
            </section>
            <section>
              <h3>白板样式</h3>
              <Slider
                label="边距"
                value={s.padding}
                min={0}
                max={160}
                change={(padding) => patch({ padding })}
              />
              <Slider
                label="圆角"
                value={s.radius}
                min={0}
                max={80}
                change={(radius) => patch({ radius })}
              />
              <Toggle
                label="阴影"
                checked={s.shadow}
                change={(shadow) => patch({ shadow })}
              />
            </section>
            <section>
              <h3>
                鼠标指示器
                <MousePointer2 size={16} />
              </h3>
              <div className="colors">
                {colors.map((color, i) => (
                  <button
                    key={i}
                    title={
                      ['绿色', '红色', '黄色', '蓝色', '紫色', '关闭指示器'][i]
                    }
                    className={color === s.pointer ? 'selected' : ''}
                    style={{
                      backgroundColor: color || 'white',
                      outlineColor: color || '#bbb',
                    }}
                    onClick={() => patch({ pointer: color })}
                  >
                    {color === s.pointer && color && (
                      <Check size={14} strokeWidth={3} />
                    )}
                  </button>
                ))}
              </div>
            </section>
          </>
        ) : tab === 1 ? (
          <>
            <section>
              <h3>人像来源</h3>
              <DeviceSelect device={camera}>
                <Camera size={17} />
                实时摄像头
              </DeviceSelect>
              <Toggle
                label="显示人像"
                checked={s.showFace}
                change={(showFace) => patch({ showFace })}
              />
              <Toggle
                label="摄像头镜像"
                checked={s.mirror}
                change={(mirror) => patch({ mirror })}
              />
              <button
                className="outline"
                onClick={() =>
                  uploadPhoto((avatar) => {
                    if (camera.stream) camera.toggle()
                    patch({ avatar, showFace: true })
                  })
                }
              >
                <ImagePlus size={17} />
                上传头像
              </button>
              <p>摄像头关闭时使用静态头像。拖动人像可调整位置。</p>
            </section>
            <section>
              <h3>人像样式</h3>
              <div className="options">
                {['圆形', '圆角方形'].map((a, i) => (
                  <button
                    key={a}
                    onClick={() => patch({ round: !i })}
                    className={s.round === !i ? 'chosen' : ''}
                  >
                    {a}
                  </button>
                ))}
              </div>
              <Slider
                label="大小"
                value={s.faceSize}
                min={10}
                max={50}
                unit="%"
                change={(faceSize) => patch({ faceSize })}
              />
              <button
                className="outline"
                onClick={() => patch({ x: 0.79, y: 0.84, faceSize: 22 })}
              >
                <Scan size={17} />
                重置人像位置
              </button>
            </section>
          </>
        ) : (
          <>
            <section>
              <h3>
                录制设置
                <MonitorPlay size={18} />
              </h3>
              <DeviceSelect device={mic}>
                <Mic size={17} />
                麦克风
              </DeviceSelect>
              <Toggle
                label="录制前倒计时 3 秒"
                checked={s.countdown}
                change={(countdown) => patch({ countdown })}
              />
            </section>
            <section>
              <h3>视频帧率</h3>
              <div className="options">
                {[24, 30, 60].map((fps) => (
                  <button
                    key={fps}
                    className={s.fps === fps ? 'chosen' : ''}
                    onClick={() => patch({ fps })}
                  >
                    {fps} fps
                  </button>
                ))}
              </div>
            </section>
            <section>
              <h3>导出格式</h3>
              <div className="options">
                <button
                  className={s.format === 'auto' ? 'chosen' : ''}
                  onClick={() => patch({ format: 'auto' })}
                >
                  MP4 优先
                </button>
                <button
                  className={s.format === 'webm' ? 'chosen' : ''}
                  onClick={() => patch({ format: 'webm' })}
                >
                  WebM
                </button>
              </div>
              <p>
                视频仅保存在本机。浏览器不支持 MP4 时会自动使用
                WebM。录制期间请保持页面在前台。
              </p>
            </section>
          </>
        )}
      </div>
    </aside>
  )
}
