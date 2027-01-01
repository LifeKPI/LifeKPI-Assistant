import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { CalendarDays, CheckSquare, Languages, Menu, Notebook, Smile, Timer } from 'lucide-react'
import { LanguageProvider, useLanguage } from './contexts/language-context'
import FreeAssistantPage from './assistant-port/FreeAssistantPage'
import './index.css'

function App() {
  const { language, setLanguage } = useLanguage()
  const ru = language === 'ru'
  const [menuOpen, setMenuOpen] = useState(false)
  useEffect(() => {
    document.documentElement.lang = language
    document.title = ru ? 'ИИ-ассистент - LifeKPI' : 'AI Assistant - LifeKPI'
    const handleKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false) }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [language, ru])
  const item = 'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100'
  return (
    <div className="flex min-h-[138.889dvh] flex-col bg-white">
      <header className="assistant-standalone-header sticky top-0 z-40 border-b border-slate-200 bg-white/90 px-3 py-2 backdrop-blur sm:px-4">
        <div className="mx-auto flex w-full max-w-7xl items-center gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          <div className="flex shrink-0 items-center gap-2">
            <img src={`${import.meta.env.BASE_URL}pomodoro-header-logo.png`} alt="" width="28" height="28" className="h-7 w-7" />
            <span className="text-sm font-semibold text-slate-900">{ru ? 'LifeKPI Ассистент' : 'LifeKPI Assistant'}</span>
          </div>
          <nav aria-label={ru ? 'Инструменты LifeKPI' : 'LifeKPI tools'} className="hidden items-center justify-center gap-1 lg:flex">
            <a href="https://lifekpi.github.io/Calendar/" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-blue-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-400">{ru ? 'Календарь' : 'Calendar'}</a>
            <a href="https://lifekpi.github.io/Habits/" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-blue-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-400">{ru ? 'Привычки' : 'Habits'}</a>
            <a href="https://lifekpi.github.io/Notes/" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-blue-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-400">{ru ? 'Заметки' : 'Notes'}</a>
            <a href="https://lifekpi.github.io/Mood/" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-blue-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-400">{ru ? 'Настроение' : 'Mood'}</a>
            <a href="https://lifekpi.github.io/Pomodoro-Timer/" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-blue-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-400">{ru ? 'Помодоро' : 'Pomodoro'}</a>
          </nav>
          <div className="relative ml-auto lg:justify-self-end">
            <button type="button" onClick={() => setMenuOpen(open => !open)} className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300 bg-slate-100 text-slate-600 shadow-sm transition-colors hover:bg-slate-200 hover:text-slate-700" aria-haspopup="menu" aria-expanded={menuOpen} aria-label={ru ? 'Ещё' : 'More options'}><Menu className="h-4 w-4" /></button>
            {menuOpen && <><div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} /><div role="menu" className="absolute right-0 top-full z-50 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
              <button type="button" role="menuitem" onClick={() => { setLanguage(ru ? 'en' : 'ru'); setMenuOpen(false) }} className={item}><Languages className="h-4 w-4 text-slate-400" />{ru ? 'Сменить язык' : 'Switch language'}</button>
              <a role="menuitem" href="https://lifekpi.github.io/Calendar/" className={`${item} lg:hidden`}><CalendarDays className="h-4 w-4 text-slate-400" />{ru ? 'Календарь' : 'Calendar'}</a>
              <a role="menuitem" href="https://lifekpi.github.io/Habits/" className={`${item} lg:hidden`}><CheckSquare className="h-4 w-4 text-slate-400" />{ru ? 'Привычки' : 'Habits'}</a>
              <a role="menuitem" href="https://lifekpi.github.io/Notes/" className={`${item} lg:hidden`}><Notebook className="h-4 w-4 text-slate-400" />{ru ? 'Заметки' : 'Notes'}</a>
              <a role="menuitem" href="https://lifekpi.github.io/Mood/" className={`${item} lg:hidden`}><Smile className="h-4 w-4 text-slate-400" />{ru ? 'Настроение' : 'Mood'}</a>
              <a role="menuitem" href="https://lifekpi.github.io/Pomodoro-Timer/" className={`${item} lg:hidden`}><Timer className="h-4 w-4 text-slate-400" />{ru ? 'Помодоро' : 'Pomodoro'}</a>
            </div></>}
          </div>
        </div>
      </header>
      <FreeAssistantPage />
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><LanguageProvider><App /></LanguageProvider></React.StrictMode>)
