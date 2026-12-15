import { useState } from 'react'
import { BookOpen, Github, X } from 'lucide-react'
import { cueFor, repositoryUrl } from './episode'
import type { Page } from './project'

export function Prompt({
  pages,
  index,
  turn,
  focus,
  repository,
  applyEnding,
  hide,
}: {
  pages: Page[]
  index: number
  turn: (n: number) => void
  focus: boolean
  repository: string
  applyEnding: (url: string) => Promise<void>
  hide: () => void
}) {
  const [input, write] = useState(repository)
  const [invalid, flag] = useState(false)
  const page = pages[index]
  const cue = page.cue ? cueFor(page.cue, repository) : undefined
  return (
    <aside className="prompt">
      <div className="cue-header">
        <BookOpen size={19} />
        本页提词<small>不会录入视频</small>
        <button title="关闭提词" onClick={hide}>
          <X size={17} />
        </button>
      </div>
      <div className="cue-body" key={page.id}>
        <nav>
          {pages.map((slide, i) => (
            <button
              key={slide.id}
              title={
                slide.cue ? cueFor(slide.cue).title : '第 ' + (i + 1) + ' 页'
              }
              aria-current={index === i ? 'step' : undefined}
              onClick={() => turn(i)}
            >
              {i + 1}
            </button>
          ))}
        </nav>
        {cue ? (
          <>
            <div className="cue-time">{cue.time}</div>
            <h2>{cue.title}</h2>
            <p>{cue.words}</p>
            <div className="direction">{cue.action}</div>
          </>
        ) : (
          <p>自由讲解页</p>
        )}
      </div>
      {!focus && (
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            const url = repositoryUrl(input)
            if (!url) {
              flag(true)
              return
            }
            await applyEnding(url)
          }}
        >
          <label htmlFor="repo">
            <Github size={17} />
            片尾仓库地址
          </label>
          <input
            id="repo"
            value={input}
            onChange={(e) => {
              write(e.target.value)
              flag(false)
            }}
            placeholder="github.com 的完整仓库链接"
          />
          {invalid && (
            <div role="alert">
              请填写 https://github.com/用户名/仓库名 或 用户名/仓库名
            </div>
          )}
          <div className="cue-actions">
            <button type="submit" className="primary">
              生成地址和二维码
            </button>
            {repository && (
              <button
                type="button"
                onClick={async () => {
                  await applyEnding('')
                  write('')
                }}
              >
                恢复预告
              </button>
            )}
          </div>
          <small>
            {repository
              ? '已生成片尾，录制前请扫码核对链接'
              : '现在使用开源预告，仓库公开后再填'}
          </small>
        </form>
      )}
    </aside>
  )
}
