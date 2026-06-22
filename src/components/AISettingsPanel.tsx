import { useEffect, useState } from 'react'
import {
  useAIConfigStore,
  DEFAULT_AI_BASE_URL,
  DEFAULT_AI_MODEL,
} from '@/store/useAIConfigStore'

interface AISettingsPanelProps {
  open: boolean
  onClose: () => void
}

export default function AISettingsPanel({ open, onClose }: AISettingsPanelProps) {
  const setConfig = useAIConfigStore((s) => s.setConfig)
  const clearApiKey = useAIConfigStore((s) => s.clearApiKey)
  const storedApiKey = useAIConfigStore((s) => s.apiKey)

  const [apiKey, setApiKey] = useState('')
  const [baseUrl, setBaseUrl] = useState(DEFAULT_AI_BASE_URL)
  const [model, setModel] = useState(DEFAULT_AI_MODEL)
  const [showKey, setShowKey] = useState(false)
  const [saved, setSaved] = useState(false)

  // 打开时从 store 同步当前配置到表单
  useEffect(() => {
    if (open) {
      const s = useAIConfigStore.getState()
      setApiKey(s.apiKey)
      setBaseUrl(s.baseUrl || DEFAULT_AI_BASE_URL)
      setModel(s.model || DEFAULT_AI_MODEL)
      setSaved(false)
    }
  }, [open])

  if (!open) return null

  const handleSave = () => {
    setConfig({
      apiKey: apiKey.trim(),
      baseUrl: baseUrl.trim() || DEFAULT_AI_BASE_URL,
      model: model.trim() || DEFAULT_AI_MODEL,
    })
    setSaved(true)
    setTimeout(onClose, 500)
  }

  const handleClearKey = () => {
    clearApiKey()
    setApiKey('')
  }

  const handleResetDefaults = () => {
    setBaseUrl(DEFAULT_AI_BASE_URL)
    setModel(DEFAULT_AI_MODEL)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 头部 */}
        <div className="flex items-center justify-between border-b border-ink-100 px-5 py-3">
          <div>
            <h2 className="text-base font-semibold text-ink-900">AI 设置</h2>
            <p className="text-xs text-ink-400">配置 API Key 与模型，保存在本地浏览器</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-ink-400 transition hover:bg-ink-100 hover:text-ink-600"
            aria-label="关闭"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* API Key */}
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">API Key</label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-..."
                autoComplete="off"
                spellCheck={false}
                className="w-full rounded-lg border border-ink-200 px-3 py-2 pr-14 text-sm text-ink-800 outline-none focus:border-ink-400 focus:ring-1 focus:ring-ink-300"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-2 py-0.5 text-xs text-ink-500 transition hover:bg-ink-100"
              >
                {showKey ? '隐藏' : '显示'}
              </button>
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <p className="text-xs text-ink-400">仅保存在本机浏览器，不会上传</p>
              {storedApiKey ? (
                <button
                  type="button"
                  onClick={handleClearKey}
                  className="text-xs text-red-500 transition hover:text-red-600"
                >
                  清除已保存的 Key
                </button>
              ) : null}
            </div>
          </div>

          {/* Base URL */}
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">API Base URL</label>
            <input
              type="text"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder={DEFAULT_AI_BASE_URL}
              spellCheck={false}
              className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm text-ink-800 outline-none focus:border-ink-400 focus:ring-1 focus:ring-ink-300"
            />
          </div>

          {/* Model */}
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-700">模型</label>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={DEFAULT_AI_MODEL}
              spellCheck={false}
              className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm text-ink-800 outline-none focus:border-ink-400 focus:ring-1 focus:ring-ink-300"
            />
          </div>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="text-xs text-ink-500 transition hover:text-ink-700"
          >
            恢复默认 URL 与模型
          </button>

          {saved ? (
            <div className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-600">已保存</div>
          ) : null}
        </div>

        {/* 底部按钮 */}
        <div className="flex gap-2 border-t border-ink-100 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-ink-200 px-4 py-2 text-sm font-medium text-ink-600 transition hover:bg-ink-100"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 rounded-lg bg-ink-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-ink-900"
          >
            保存
          </button>
        </div>
      </div>
    </div>
  )
}
