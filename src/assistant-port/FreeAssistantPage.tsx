import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react"
import { ArrowLeft, ArrowRight, History, ImagePlus, Settings2, X } from "lucide-react"
import { useLanguage } from "../contexts/language-context"
import AssistantComposer, { type RuixenMoonSendOptions } from "./AssistantComposer"
import ChatHistoryModal from "./ChatHistoryModal"
import AISettingsModal from "./AISettingsModal"
import { AI_KEYS_STORAGE, DEFAULT_MODEL, MODEL_STORAGE, isValidModel, readOpenRouterKey, requestOpenRouter, saveOpenRouterKey } from "./openrouter"

type Message = { id: string; role: "user" | "assistant"; content: string; imageDataUrl?: string; imageName?: string }

export default function FreeAssistantPage() {
  const { language } = useLanguage()
  const en = language === "en"
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [attachment, setAttachment] = useState<{ imageDataUrl: string; imageName: string } | null>(null)
  const [attachmentError, setAttachmentError] = useState("")
  const [chatHeight, setChatHeight] = useState<number>()
  const [showHistory, setShowHistory] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [apiKey, setApiKey] = useState(() => readOpenRouterKey())
  const [model, setModel] = useState(() => {
    try { const saved = localStorage.getItem(MODEL_STORAGE); return saved && isValidModel(saved) ? saved : DEFAULT_MODEL } catch { return DEFAULT_MODEL }
  })
  const [pending, setPending] = useState(false)
  const [requestError, setRequestError] = useState("")
  const requestRef = useRef<AbortController | null>(null)
  const requestIdRef = useRef(0)
  const messagesRef = useRef<HTMLDivElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const [timestamp] = useState(() => new Date().toISOString())
  const hasMessages = messages.length > 0

  useEffect(() => {
    const syncKeys = (event: StorageEvent) => { if (event.key === AI_KEYS_STORAGE) setApiKey(readOpenRouterKey()) }
    window.addEventListener("storage", syncKeys)
    return () => { window.removeEventListener("storage", syncKeys); requestIdRef.current += 1; requestRef.current?.abort() }
  }, [])

  useEffect(() => {
    if (!hasMessages) return
    const header = document.querySelector("header")
    const updateHeight = () => setChatHeight(Math.max(320, (window.visualViewport?.height || window.innerHeight) - (header?.getBoundingClientRect().height || 0)))
    updateHeight()
    const observer = header && typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateHeight) : null
    if (header) observer?.observe(header)
    window.addEventListener("resize", updateHeight)
    window.visualViewport?.addEventListener("resize", updateHeight)
    return () => {
      observer?.disconnect()
      window.removeEventListener("resize", updateHeight)
      window.visualViewport?.removeEventListener("resize", updateHeight)
    }
  }, [hasMessages])

  useLayoutEffect(() => {
    const list = messagesRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages])

  const runRequest = (conversation: Message[], key: string, selectedModel: string) => {
    const controller = new AbortController()
    const requestId = ++requestIdRef.current
    requestRef.current = controller
    setPending(true)
    setRequestError("")
    void requestOpenRouter({ key, model: selectedModel, messages: conversation, signal: controller.signal })
      .then((content: string) => {
        if (requestId !== requestIdRef.current) return
        setMessages(previous => [...previous, { id: crypto.randomUUID(), role: "assistant", content }])
      })
      .catch((error: unknown) => {
        if (requestId !== requestIdRef.current || (error instanceof Error && error.name === "AbortError")) return
        const code = error instanceof Error ? error.message : ""
        if (code === "OPENROUTER_401" || code === "OPENROUTER_403") setRequestError(en ? "OpenRouter rejected the key or access. Check AI settings." : "OpenRouter отклонил ключ или доступ. Проверьте настройки ИИ.")
        else if (code === "OPENROUTER_402") setRequestError(en ? "Insufficient OpenRouter credits for this request." : "Недостаточно средств на балансе OpenRouter для этого запроса.")
        else if (code === "OPENROUTER_429") setRequestError(en ? "OpenRouter request limit reached. Try again later." : "Достигнут лимит запросов OpenRouter. Попробуйте позже.")
        else if (code === "OPENROUTER_400" || code === "OPENROUTER_404") setRequestError(en ? "The request could not be processed. Check the model ID and whether it supports the attached image." : "Не удалось обработать запрос. Проверьте ID модели и поддержку прикреплённого изображения.")
        else if (code === "EMPTY_RESPONSE") setRequestError(en ? "The model returned an empty answer. Try again." : "Модель вернула пустой ответ. Попробуйте ещё раз.")
        else setRequestError(en ? "Could not get a response from OpenRouter. Check the connection and model, then try again." : "Не удалось получить ответ от OpenRouter. Проверьте подключение и модель, затем попробуйте ещё раз.")
      })
      .finally(() => {
        if (requestId !== requestIdRef.current) return
        requestRef.current = null
        setPending(false)
      })
  }
  const addMessage = (content: string, options?: RuixenMoonSendOptions): boolean => {
    if ((!content.trim() && !options?.imageDataUrl) || requestRef.current) return false
    const key = readOpenRouterKey()
    if (!key) { setApiKey(""); setShowSettings(true); return false }
    const next: Message[] = [...messages, { id: crypto.randomUUID(), role: "user", content: content.trim(), ...options }]
    setMessages(next)
    runRequest(next, key, model)
    return true
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!input.trim() && !attachment) return
    if (addMessage(input, attachment || undefined)) {
      setInput("")
      setAttachment(null)
      setAttachmentError("")
    }
  }
  const onImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    if (!file.type.startsWith("image/") || file.size > 4 * 1024 * 1024) {
      setAttachmentError(en ? "Choose an image up to 4 MB." : "Выберите изображение размером до 4 МБ.")
      return
    }
    setAttachmentError("")
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") setAttachment({ imageDataUrl: reader.result, imageName: file.name })
    }
    reader.onerror = () => setAttachmentError(en ? "Could not open the image." : "Не удалось открыть изображение.")
    reader.readAsDataURL(file)
  }
  const reset = () => { requestIdRef.current += 1; requestRef.current?.abort(); requestRef.current = null; setPending(false); setRequestError(""); setMessages([]); setInput(""); setAttachment(null); setAttachmentError(""); setShowHistory(false) }
  const openSettings = () => { setApiKey(readOpenRouterKey()); setShowSettings(true) }
  const saveSettings = (key: string, selectedModel: string) => {
    try {
      saveOpenRouterKey(key)
      localStorage.setItem(MODEL_STORAGE, selectedModel)
      setApiKey(key)
      setModel(selectedModel)
      setShowSettings(false)
      return true
    } catch { return false }
  }
  const retry = () => {
    const key = readOpenRouterKey()
    if (!key) { setApiKey(""); setShowSettings(true); return }
    if (!requestRef.current && messages.length) runRequest(messages, key, model)
  }
  const chats = messages.length ? [{ id: "preview", title: messages[0].content || (en ? "Image" : "Изображение"), lastMessage: messages[messages.length - 1].content, timestamp, messages }] : []
  const note = en ? "Messages are sent to OpenRouter. Chat history is not saved after refreshing." : "Сообщения отправляются в OpenRouter. История чата не сохраняется после обновления страницы."

  return (
    <main className="flex-1 bg-white dark:bg-slate-950" style={{ zoom: 1 / 0.72 }}>
      <div className={messages.length ? "mx-auto flex w-full max-w-[1100px] flex-col px-4 sm:px-6 lg:px-12" : "relative mx-auto flex min-h-[calc(100dvh-53px)] w-full max-w-[1100px] flex-col px-4 py-16 sm:px-6 lg:px-12"} style={messages.length ? { height: chatHeight ? `${chatHeight}px` : "calc(100dvh - 80px)", minHeight: 320 } : undefined}>
        {messages.length > 0 && <div className="flex shrink-0 items-center justify-between border-b border-slate-100 dark:border-slate-800 py-3">
          <button type="button" onClick={reset} className="lifekpi-create-action inline-flex min-h-11 items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white sm:text-base"><ArrowLeft size={18} />{en ? "New chat" : "Новый чат"}</button>
          <div className="flex items-center"><button type="button" onClick={() => setShowHistory(true)} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 sm:text-base"><History size={18} />{en ? "Chat history" : "История чата"}</button><button type="button" onClick={openSettings} aria-label={en ? "AI settings" : "Настройки ИИ"} title={en ? "AI settings" : "Настройки ИИ"} className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"><Settings2 size={20} /></button></div>
        </div>}
        {messages.length === 0 ? (
          <div className="my-auto w-full">
            <button type="button" onClick={openSettings} className="absolute right-4 top-3 z-10 inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 sm:right-6 lg:right-12"><Settings2 size={18} />{en ? "AI settings" : "Настройки ИИ"}</button>
            <AssistantComposer pageScroll showQuickActions={false} title={en ? "What shall we do today?" : "Что сделаем сегодня?"} subtitle={en ? "Your personal productivity assistant" : "Ваш помощник для продуктивной жизни"} placeholder={en ? "Describe it in your own words…" : "Опиши своими словами…"} onSendMessage={addMessage} onOpenChatHistory={() => setShowHistory(true)} />
            <p className="mx-auto mt-4 text-center text-sm text-slate-500 dark:text-slate-400" role="status">{note}</p>
          </div>
        ) : (
          <div className="flex min-h-0 w-full flex-1 flex-col">
            <div ref={messagesRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain py-6 pr-1 sm:py-8" aria-live="polite" aria-label={en ? "Messages" : "Сообщения"} tabIndex={0}>
              {messages.map(message => <div key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}><div className={`max-w-[min(88%,42rem)] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-base leading-6 text-slate-900 dark:text-slate-100 [overflow-wrap:anywhere] ${message.role === "user" ? "rounded-br-md bg-blue-50 dark:bg-blue-900/40" : "rounded-bl-md bg-slate-100 dark:bg-slate-800"}`}>{message.imageDataUrl && <img src={message.imageDataUrl} alt={message.imageName || ""} className={message.content ? "mb-2 max-h-64 max-w-full rounded-lg object-contain" : "max-h-64 max-w-full rounded-lg object-contain"} />}{message.content}</div></div>)}
              {pending && <p className="text-sm text-slate-500 dark:text-slate-400" role="status">{en ? "Thinking…" : "Думаю…"}</p>}
              {requestError && <div role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300"><p>{requestError}</p><button type="button" onClick={retry} className="mt-2 font-semibold underline underline-offset-2">{en ? "Try again" : "Повторить запрос"}</button></div>}
            </div>
            <div className="shrink-0 bg-white dark:bg-slate-900 pb-4 pt-2 sm:pb-5">
              <form onSubmit={submit} className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-sm focus-within:border-blue-400">
                {attachment && <div className="mb-2 flex items-center gap-2 rounded-lg bg-slate-50 dark:bg-slate-800 p-2"><img src={attachment.imageDataUrl} alt="" className="h-10 w-10 rounded-md object-cover" /><span className="min-w-0 flex-1 truncate text-xs text-slate-600 dark:text-slate-300">{attachment.imageName}</span><button type="button" onClick={() => setAttachment(null)} aria-label={en ? "Remove image" : "Убрать изображение"} className="rounded-md p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"><X size={16} /></button></div>}
                <label className="sr-only" htmlFor="assistant-preview-message">{en ? "Message" : "Сообщение"}</label>
                <textarea id="assistant-preview-message" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.innerWidth >= 640 && !window.matchMedia("(pointer: coarse)").matches) { e.preventDefault(); e.currentTarget.form?.requestSubmit() } }} placeholder={en ? "Write a message…" : "Напишите сообщение…"} rows={2} className="block min-h-[88px] max-h-40 w-full resize-y bg-transparent px-1 py-1 text-base leading-6 text-slate-900 dark:text-slate-100 outline-none placeholder:text-slate-500 dark:placeholder:text-slate-400" />
                <div className="mt-1 flex items-center justify-between"><div><input ref={imageInputRef} type="file" accept="image/*" onChange={onImageChange} className="sr-only" tabIndex={-1} aria-hidden="true" /><button type="button" onClick={() => imageInputRef.current?.click()} aria-label={en ? "Attach an image" : "Прикрепить изображение"} className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"><ImagePlus size={20} /></button></div><button type="submit" disabled={pending || (!input.trim() && !attachment)} aria-label={en ? "Send" : "Отправить"} className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#4169FF] text-white transition-colors hover:bg-[#3158e6] disabled:cursor-not-allowed disabled:bg-slate-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"><ArrowRight size={20} /></button></div>
              </form>
              {attachmentError && <p className="mt-2 text-xs text-red-600 dark:text-red-400" role="alert">{attachmentError}</p>}
              <p className="mt-2 text-center text-xs leading-5 text-slate-500 dark:text-slate-400 sm:text-sm" role="status">{note}</p>
            </div>
          </div>
        )}
      </div>
      {showHistory && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/70 p-3" onClick={() => setShowHistory(false)}>
        <div role="dialog" aria-modal="true" aria-labelledby="assistant-chat-history-title" className="relative flex h-[min(460px,calc(100dvh-2rem))] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl" onClick={event => event.stopPropagation()}>
          <ChatHistoryModal isOpen={showHistory} onClose={() => setShowHistory(false)} currentChatId="preview" chats={chats} onOpenChat={() => setShowHistory(false)} onCreateChat={reset} onDeleteChat={reset} />
        </div>
      </div>}
      {showSettings && <AISettingsModal en={en} apiKey={apiKey} model={model} onClose={() => setShowSettings(false)} onSave={saveSettings} />}
    </main>
  )
}
