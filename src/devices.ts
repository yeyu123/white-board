import { useRef, useState, useEffect } from 'react'
import type { Device } from './Inspector'

export function useDevice(
  kind: 'video' | 'audio',
  notify: (s: string) => void,
  opened?: () => void,
): Device {
  const [stream, set] = useState<MediaStream | null>(null)
  const [devices, list] = useState<MediaDeviceInfo[]>([])
  const busy = useRef(false)
  const [pending, wait] = useState(false)
  useEffect(() => () => stream?.getTracks().forEach((t) => t.stop()), [stream])
  async function select(id?: string) {
    if (busy.current) return
    busy.current = true
    wait(true)
    const name = kind === 'video' ? '摄像头' : '麦克风'
    try {
      const active = await navigator.mediaDevices.getUserMedia({
        [kind]: { deviceId: id ? { exact: id } : undefined },
      })
      active.getTracks()[0].onended = () => {
        set(null)
        notify(name + '已断开')
      }
      set(active)
      opened?.()
      list(
        (await navigator.mediaDevices.enumerateDevices()).filter(
          (d) => d.kind === kind + 'input',
        ),
      )
    } catch (e) {
      console.error(e)
      notify(name + '不可用，请检查设备和浏览器权限')
    } finally {
      busy.current = false
      wait(false)
    }
  }
  return {
    pending,
    stream,
    devices,
    select,
    toggle() {
      if (stream) set(null)
      else select()
    },
  }
}
