import { defineAgent } from 'eve'

export default defineAgent({
  model: 'openai/gpt-5.4-mini',
  modelOptions: { providerOptions: { gateway: { only: ['openai'] } } },
  reasoning: 'low',
  defaultTools: false,
  limits: {
    sessionTimeoutMs: 60 * 60 * 1000,
    sessionUsage: ({ total }) => total.inputTokens >= 120_000 || total.outputTokens >= 12_000,
  },
})
