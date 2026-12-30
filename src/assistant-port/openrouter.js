export const AI_KEYS_STORAGE = 'lifekpi.calendar.ai-keys.v1'
export const MODEL_STORAGE = 'lifekpi.assistant.openrouter-model.v1'
export const DEFAULT_MODEL = 'deepseek/deepseek-chat'

export function readOpenRouterKey(storage = localStorage) {
  try {
    const keys = JSON.parse(storage.getItem(AI_KEYS_STORAGE) || '{}')
    return typeof keys?.openrouter === 'string' ? keys.openrouter.trim() : ''
  } catch {
    return ''
  }
}

export function saveOpenRouterKey(key, storage = localStorage) {
  const raw = storage.getItem(AI_KEYS_STORAGE)
  const keys = raw ? JSON.parse(raw) : {}
  if (!keys || typeof keys !== 'object' || Array.isArray(keys)) throw new Error('INVALID_STORAGE')
  storage.setItem(AI_KEYS_STORAGE, JSON.stringify({ ...keys, openrouter: key.trim() }))
}

export function isValidModel(model) {
  return /^[a-zA-Z0-9][a-zA-Z0-9._:/-]{1,199}$/.test(model) && !model.includes('://')
}

export async function requestOpenRouter({ key, model, messages, signal, fetchImpl = fetch }) {
  if (!key.trim()) throw new Error('API_KEY_MISSING')
  if (!isValidModel(model)) throw new Error('INVALID_MODEL')
  const requestMessages = [{
    role: 'system',
    content: 'You are the LifeKPI productivity assistant. Answer in the user’s language. You can offer advice and help plan, but you cannot access or change the user’s tasks, calendar, habits, notes, or other data. Never claim that you have made such changes. Use plain text with clear paragraphs and lists.',
  }, ...messages.map(message => ({
    role: message.role,
    content: message.imageDataUrl
      ? [{ type: 'text', text: message.content || 'Please help with this image.' }, { type: 'image_url', image_url: { url: message.imageDataUrl } }]
      : message.content,
  }))]
  const response = await fetchImpl('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key.trim()}` },
    body: JSON.stringify({ model, messages: requestMessages, max_tokens: 1024 }),
    signal,
  })
  if (!response.ok) throw new Error(`OPENROUTER_${response.status}`)
  const data = await response.json()
  const content = data?.choices?.[0]?.message?.content
  if (typeof content !== 'string' || !content.trim()) throw new Error('EMPTY_RESPONSE')
  return content.trim()
}
