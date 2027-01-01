import { useEffect, useMemo, useRef, useState } from 'react';
import { MessageCircle, Plus, Search, Trash2, X } from 'lucide-react';
import { useLanguage } from '../contexts/language-context';

type Chat = { id: string; title: string; lastMessage: string; timestamp?: string; messages?: unknown[] };
type Props = {
  isOpen: boolean;
  onClose: () => void;
  currentChatId?: string;
  chats: Chat[];
  onOpenChat: (chatId: string) => void;
  onCreateChat: () => void;
  onDeleteChat: (chatId: string) => void;
};

export default function ChatHistoryModal({ isOpen, onClose, currentChatId, chats, onOpenChat, onCreateChat, onDeleteChat }: Props) {
  const { language } = useLanguage();
  const en = language === 'en';
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const filteredChats = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return term ? chats.filter(chat => `${chat.title} ${chat.lastMessage}`.toLocaleLowerCase().includes(term)) : chats;
  }, [chats, query]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="flex min-h-0 flex-1 flex-col text-slate-900 dark:text-slate-100">
      <div className="relative flex items-start justify-center px-5 pt-6 sm:px-7 sm:pt-7">
        <div className="pr-7 text-center">
          <h2 id="assistant-chat-history-title" className="text-base font-bold">{en ? 'Chat history' : 'История чатов'}</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{en ? 'Current conversation' : 'Текущий диалог'}</p>
        </div>
        <button type="button" onClick={onClose} autoFocus aria-label={en ? 'Close' : 'Закрыть'} className="absolute right-4 top-4 rounded-lg p-2 text-slate-500 dark:text-slate-400 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="px-5 pt-5 sm:px-7">
        <label className="relative block">
          <span className="sr-only">{en ? 'Search conversations' : 'Поиск по чатам'}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input ref={searchRef} value={query} onChange={event => setQuery(event.target.value)} placeholder={en ? 'Search chats' : 'Поиск по чатам'} className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 outline-none transition-colors placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-blue-500 focus:bg-white" />
        </label>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4 pt-4 sm:px-7">
        {filteredChats.length === 0 ? (
          <div className="flex min-h-[180px] flex-col items-center justify-center text-center">
            <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-900/40 text-blue-500"><MessageCircle className="h-5 w-5" aria-hidden="true" /></span>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{query.trim() ? (en ? 'No chats found' : 'Ничего не найдено') : (en ? 'No conversations yet' : 'Пока нет диалогов')}</p>
            <p className="mt-1 max-w-[260px] text-xs leading-5 text-slate-500 dark:text-slate-400">{query.trim() ? (en ? 'Try a different search' : 'Попробуйте изменить запрос') : (en ? 'Your current conversation will appear here.' : 'Здесь появится текущий диалог.')}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredChats.map(chat => (
              <div key={chat.id} className={`flex items-center gap-2 rounded-xl border p-2.5 ${chat.id === currentChatId ? 'border-blue-200 bg-blue-50/50 dark:bg-blue-900/30' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'}`}>
                <button type="button" onClick={() => onOpenChat(chat.id)} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-900/40 text-blue-500"><MessageCircle className="h-4 w-4" aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{chat.title || (en ? 'New chat' : 'Новый чат')}</span><span className="mt-1 block truncate text-xs text-slate-500 dark:text-slate-400">{chat.lastMessage || (en ? 'No messages' : 'Нет сообщений')}</span></span>
                  {chat.timestamp && <span className="hidden shrink-0 text-[10px] text-slate-500 dark:text-slate-400 sm:block">{new Date(chat.timestamp).toLocaleDateString(en ? 'en-US' : 'ru-RU', { day: 'numeric', month: 'short' })}</span>}
                </button>
                <button type="button" onClick={() => onDeleteChat(chat.id)} aria-label={en ? 'Delete chat' : 'Удалить чат'} className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-slate-100 dark:border-slate-800 px-5 py-4 sm:px-7">
        <button type="button" onClick={onCreateChat} className="lifekpi-create-action inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-[#4169FF] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#3158e6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"><Plus className="h-4 w-4" aria-hidden="true" />{en ? 'New chat' : 'Новый чат'}</button>
      </div>
    </div>
  );
}
