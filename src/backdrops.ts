// Local, deterministic wallpapers. The preview and the encoder use the same bitmap.
const themes = [
  [
    '#858cfb',
    '#cfbeff',
    '#ffe1cf',
    '#bca6f3',
    '#a085de',
    '#7572d8',
    '#4146aa',
    '#222355',
  ],
  [
    '#70bfd4',
    '#e3f1df',
    '#fff1bf',
    '#acd5be',
    '#74bdb2',
    '#379592',
    '#236277',
    '#173b4c',
  ],
  [
    '#ff947b',
    '#ffc1ab',
    '#ffdfac',
    '#f8ac86',
    '#ea8679',
    '#c55d65',
    '#824354',
    '#492f4a',
  ],
  [
    '#5284ce',
    '#afd9fc',
    '#f9f5df',
    '#8ab4ec',
    '#5e94d2',
    '#386aba',
    '#243f89',
    '#14254b',
  ],
]
function wallpaper(id: number) {
  const c = document.createElement('canvas')
  const w = (c.width = 1200),
    h = (c.height = 1600)
  const g = c.getContext('2d')!
  let seed = 378 + id
  function rnd() {
    return (seed = (seed * 16807) % 2147483647) / 2147483647
  }
  const grad = g.createLinearGradient(0, 0, 0, h)
  if (id < 4) {
    const p = themes[id]
    grad.addColorStop(0, p[0])
    grad.addColorStop(0.24, p[1])
    grad.addColorStop(0.55, p[2])
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
    function glow(x: number, y: number, r: number, color: string) {
      const gr = g.createRadialGradient(x, y, 0, x, y, r)
      gr.addColorStop(0, color)
      gr.addColorStop(1, color + '00')
      g.fillStyle = gr
      g.fillRect(x - r, y - r, r * 2, r * 2)
    }
    glow(1100, 100, 740, p[2])
    glow(50, 410, 460, '#fff3ee')
    for (let i = 0; i < 65; i++) {
      const x = rnd() * w,
        y = rnd() * 700
      g.save()
      g.translate(x, y)
      g.scale(1, 0.16)
      g.globalAlpha = 0.22
      glow(0, 0, 100 + rnd() * 290, '#ffffff')
      g.restore()
    }
    for (let k = 0; k < 5; k++) {
      const base = 710 + k * 184,
        phase = rnd() * 7
      const slope = (x: number) =>
        base +
        Math.sin(x * 0.005 + phase) * 91 +
        Math.sin(x * 0.011 + phase) * 31 +
        Math.sin(x * 0.021 + phase) * 13
      g.fillStyle = p[k + 3]
      g.beginPath()
      g.moveTo(0, h)
      let rough = 0
      for (let i = 0; i <= w; i++) {
        rough = rough * 0.962 + (rnd() - 0.5) * 7
        const y = slope(i) + rough
        g.lineTo(i, y)
        if (k > 1 && rnd() < 0.11) {
          const s = rnd() * (k - 1) * 32
          for (let j = 0; j < 7; j++) {
            const b = s * (1 - j * 0.11),
              a = s * (0.1 - j * 0.012)
            g.lineTo(i - a, y - s + b)
            g.lineTo(i, y - s + b * 0.52)
            g.lineTo(i + a, y - s + b)
          }
          g.lineTo(i, y)
        }
      }
      g.lineTo(w, h)
      g.fill()
    }
  } else {
    const colors = [
      ['#ffd6ed', '#e4b5ff', '#8b9aff'],
      ['#ffdc8f', '#ffaaa2', '#f58a7c'],
      ['#7ededa', '#a3cafe', '#6379e3'],
      ['#e7eac3', '#bdd7aa', '#679c83'],
      ['#fbf4e5', '#f2e6cf', '#dbccb4'],
      ['#414156', '#272837', '#131321'],
      ['#fff', '#fff', '#fff'],
    ][id - 4]
    const bg = g.createLinearGradient(0, 0, w, h)
    colors.forEach((v, i) => bg.addColorStop(i / 2, v))
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)
    if (id < 8) {
      for (let i = 0; i < 3; i++) {
        g.fillStyle = '#ffffff42'
        g.beginPath()
        g.moveTo(0, h)
        g.lineTo(0, 250 + i * 370)
        g.bezierCurveTo(680, 950 + i * 150, 690, i * 180, w, i * 380)
        g.lineTo(w, h)
        g.fill()
      }
    }
  }
  if (id !== 10) {
    const frame = g.getImageData(0, 0, w, h)
    for (let i = 0; i < frame.data.length; i += 4) {
      const v = (rnd() - 0.5) * 15
      for (let j = 0; j < 3; j++) frame.data[i + j] += v
    }
    g.putImageData(frame, 0, 0)
  }
  return c.toDataURL('image/jpeg', 0.9)
}
export const wallpapers = Array.from({ length: 11 }, (_, i) => wallpaper(i))
