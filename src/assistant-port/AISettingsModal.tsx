import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { DEFAULT_MODEL, isValidModel } from './openrouter'

type Props = {
  en: boolean
  apiKey: string
  model: string
  onClose: () => void
  onSave: (apiKey: string, model: string) => boolean
}

export default function AISettingsModal({ en, apiKey, model, onClose, onSave }: Props) {
  const [keyDraft, setKeyDraft] = useState(apiKey)
  const [modelDraft, setModelDraft] = useState(model || DEFAULT_MODEL)
  const [error, setError] = useState('')
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); previous?.focus() }
  }, [onClose])

  const save = () => {
    const trimmedKey = keyDraft.trim()
    const trimmedModel = modelDraft.trim()
    if (trimmedKey && !trimmedKey.startsWith('sk-or-v1-')) {
      setError(en ? 'Enter an OpenRouter API key.' : 'Укажите API-ключ OpenRouter.')
      return
    }
    if (!isValidModel(trimmedModel)) {
      setError(en ? 'Enter a valid model ID, for example deepseek/deepseek-chat.' : 'Укажите ID модели, например deepseek/deepseek-chat.')
      return
    }
    if (!onSave(trimmedKey, trimmedModel)) {
      setError(en ? 'Could not save settings. Check your browser storage.' : 'Не удалось сохранить настройки. Проверьте хранилище браузера.')
    }
  }

  return <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/70 p-3" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <section role="dialog" aria-modal="true" aria-labelledby="ai-settings-title" className="flex max-h-[min(90dvh,720px)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xl">
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-700 px-5 py-4 sm:px-6">
        <div><h2 id="ai-settings-title" className="text-lg font-semibold">{en ? 'AI settings' : 'Настройки ИИ'}</h2><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{en ? 'Connect your OpenRouter key.' : 'Подключите свой ключ OpenRouter.'}</p></div>
        <button ref={closeRef} type="button" onClick={onClose} aria-label={en ? 'Close' : 'Закрыть'} className="rounded-lg p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"><X className="h-5 w-5" /></button>
      </div>
      <div className="space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
        <div><label htmlFor="assistant-openrouter-key" className="block text-sm font-medium">{en ? 'OpenRouter API key' : 'API-ключ OpenRouter'}</label>
          <input id="assistant-openrouter-key" type="password" autoComplete="off" spellCheck={false} value={keyDraft} onChange={event => setKeyDraft(event.target.value)} placeholder="sk-or-v1-..." className="ph-no-capture ym-disable-keys mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" data-clarity-mask="true" />
          <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">{en ? 'Leave empty to remove the saved key.' : 'Чтобы удалить сохранённый ключ, оставьте поле пустым.'}</p>
        </div>
        <div><label htmlFor="assistant-openrouter-model" className="block text-sm font-medium">{en ? 'Model ID' : 'ID модели'}</label>
          <input id="assistant-openrouter-model" list="assistant-openrouter-models" value={modelDraft} onChange={event => setModelDraft(event.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder={DEFAULT_MODEL} className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
          <datalist id="assistant-openrouter-models"><option value="deepseek/deepseek-chat" /><option value="google/gemini-2.5-flash" /><option value="openrouter/free" /></datalist>
          <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">{en ? 'Enter a model ID from OpenRouter, for example google/gemini-2.5-flash. To send images, choose a vision model.' : 'Укажите ID модели из OpenRouter, например google/gemini-2.5-flash. Для изображений нужна модель с их поддержкой.'} <a href="https://openrouter.ai/models" target="_blank" rel="noopener noreferrer" className="text-[#4169FF] underline underline-offset-2">{en ? 'Browse models' : 'Список моделей'}</a></p>
        </div>
        <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">{en ? 'The key is stored unencrypted in this browser, as in LifeKPI Calendar, and may be accessible to site scripts and browser extensions. Messages and attached images are sent to OpenRouter and its model providers; their charges may apply.' : 'Ключ хранится в этом браузере без шифрования, как в LifeKPI Calendar, и может быть доступен скриптам сайта и расширениям. Сообщения и изображения отправляются в OpenRouter и выбранным поставщикам модели; запросы могут оплачиваться по их тарифам.'}</p>
        {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      </div>
      <div className="flex justify-end gap-3 border-t border-slate-200 dark:border-slate-700 px-5 py-4 sm:px-6"><button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">{en ? 'Cancel' : 'Отмена'}</button><button type="button" onClick={save} className="lifekpi-create-action rounded-lg px-4 py-2 text-sm font-semibold text-white">{en ? 'Save' : 'Сохранить'}</button></div>
    </section>
  </div>
}
