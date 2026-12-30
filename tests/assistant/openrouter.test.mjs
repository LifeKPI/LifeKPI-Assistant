import test from 'node:test'
import assert from 'node:assert/strict'
import { AI_KEYS_STORAGE, isValidModel, readOpenRouterKey, requestOpenRouter, saveOpenRouterKey } from '../../src/assistant-port/openrouter.js'

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial))
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
}

test('calendar keys are preserved while saving and clearing OpenRouter', () => {
  const storage = memoryStorage({ [AI_KEYS_STORAGE]: JSON.stringify({ deepseek: 'other', google: 'other-google' }) })
  saveOpenRouterKey(' sk-or-v1-test ', storage)
  assert.equal(readOpenRouterKey(storage), 'sk-or-v1-test')
  assert.deepEqual(JSON.parse(storage.getItem(AI_KEYS_STORAGE)), { deepseek: 'other', google: 'other-google', openrouter: 'sk-or-v1-test' })
  saveOpenRouterKey('', storage)
  assert.equal(readOpenRouterKey(storage), '')
  assert.equal(JSON.parse(storage.getItem(AI_KEYS_STORAGE)).deepseek, 'other')
})

test('malformed stored keys are not overwritten', () => {
  const storage = memoryStorage({ [AI_KEYS_STORAGE]: '{invalid' })
  assert.throws(() => saveOpenRouterKey('sk-or-v1-test', storage))
  assert.equal(storage.getItem(AI_KEYS_STORAGE), '{invalid')
})

test('sends the conversation and image to the fixed OpenRouter endpoint', async () => {
  let captured
  const answer = await requestOpenRouter({ key: 'test-key', model: 'google/gemini-2.5-flash', messages: [
    { role: 'user', content: 'Hello' }, { role: 'assistant', content: 'Hi' },
    { role: 'user', content: 'Look', imageDataUrl: 'data:image/png;base64,abc' },
  ], fetchImpl: async (url, init) => { captured = { url, init }; return { ok: true, json: async () => ({ choices: [{ message: { content: 'Done' } }] }) } } })
  assert.equal(answer, 'Done')
  assert.equal(captured.url, 'https://openrouter.ai/api/v1/chat/completions')
  assert.equal(captured.init.headers.Authorization, 'Bearer test-key')
  const body = JSON.parse(captured.init.body)
  assert.equal(body.model, 'google/gemini-2.5-flash')
  assert.equal(body.messages.length, 4)
  assert.equal(body.messages[0].role, 'system')
  assert.deepEqual(body.messages[3].content[1], { type: 'image_url', image_url: { url: 'data:image/png;base64,abc' } })
})

test('rejects invalid input and handles provider failures without leaking response data', async () => {
  assert.equal(isValidModel('https://example.com'), false)
  await assert.rejects(requestOpenRouter({ key: '', model: 'openrouter/free', messages: [] }), /API_KEY_MISSING/)
  await assert.rejects(requestOpenRouter({ key: 'test-key', model: 'https://example.com', messages: [] }), /INVALID_MODEL/)
  await assert.rejects(requestOpenRouter({ key: 'test-key', model: 'openrouter/free', messages: [], fetchImpl: async () => ({ ok: false, status: 401 }) }), /OPENROUTER_401/)
  await assert.rejects(requestOpenRouter({ key: 'test-key', model: 'openrouter/free', messages: [], fetchImpl: async () => ({ ok: true, json: async () => ({ choices: [] }) }) }), /EMPTY_RESPONSE/)
})

test('passes cancellation through to the provider request', async () => {
  const controller = new AbortController()
  let observedSignal
  const request = requestOpenRouter({ key: 'test-key', model: 'openrouter/free', messages: [], signal: controller.signal, fetchImpl: async (_url, init) => {
    observedSignal = init.signal
    return new Promise((_resolve, reject) => init.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true }))
  } })
  controller.abort()
  assert.equal(observedSignal, controller.signal)
  await assert.rejects(request, { name: 'AbortError' })
})
