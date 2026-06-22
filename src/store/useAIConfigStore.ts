import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** DeepSeek 官方 API 端点 */
export const DEFAULT_AI_BASE_URL = 'https://api.deepseek.com'
/** 默认模型名 */
export const DEFAULT_AI_MODEL = 'deepseek-v4-flash'

export interface AIConfig {
  apiKey: string
  baseUrl: string
  model: string
}

interface AIConfigStore extends AIConfig {
  /** 写入配置（合并更新） */
  setConfig: (config: Partial<AIConfig>) => void
  /** 清除已保存的 API Key */
  clearApiKey: () => void
}

/**
 * AI 配置 store，持久化到 localStorage（key: daytrace-ai-config）。
 * 取代原先通过 .env 读取的方式，改为前端表单填写。
 */
export const useAIConfigStore = create<AIConfigStore>()(
  persist(
    (set) => ({
      apiKey: '',
      baseUrl: DEFAULT_AI_BASE_URL,
      model: DEFAULT_AI_MODEL,
      setConfig: (config) =>
        set((state) => ({
          ...state,
          apiKey: config.apiKey ?? state.apiKey,
          baseUrl: config.baseUrl ?? state.baseUrl,
          model: config.model ?? state.model,
        })),
      clearApiKey: () => set({ apiKey: '' }),
    }),
    {
      name: 'daytrace-ai-config',
      version: 1,
    },
  ),
)
