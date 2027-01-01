"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>((props, ref) => <textarea {...props} ref={ref} />);
const Button = (props: React.ButtonHTMLAttributes<HTMLButtonElement>) => <button {...props} />;
const cn = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");
import {
  ArrowRight,
  Image,
  ChevronRight,
  X,
  Loader2,
} from "lucide-react";






import { useLanguage } from "../contexts/language-context";


interface AutoResizeProps {
  minHeight: number;
  maxHeight?: number;
}

function useAutoResizeTextarea({ minHeight, maxHeight }: AutoResizeProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = useCallback(
    (reset?: boolean) => {
      const textarea = textareaRef.current;
      if (!textarea) return;

      if (reset) {
        textarea.style.height = `${minHeight}px`;
        return;
      }

      textarea.style.height = `${minHeight}px`; // reset first
      const newHeight = Math.max(
        minHeight,
        Math.min(textarea.scrollHeight, maxHeight ?? Infinity)
      );
      textarea.style.height = `${newHeight}px`;
    },
    [minHeight, maxHeight]
  );

  useEffect(() => {
    if (textareaRef.current) textareaRef.current.style.height = `${minHeight}px`;
  }, [minHeight]);

  return { textareaRef, adjustHeight };
}

export type RuixenMoonSendOptions = {
  imageDataUrl?: string;
  imageName?: string;
};

interface RuixenMoonChatProps {
  onSendMessage?: (message: string, options?: RuixenMoonSendOptions) => boolean | void | Promise<boolean | void>;
  onQuickActionSelect?: (id: (typeof MOBILE_QUICK_IDS)[number]) => void;
  placeholder?: string;
  title?: string;
  subtitle?: string;
  /** Мобильный экран: открыть список чатов / историю */
  onOpenChatHistory?: () => void;
  /**
   * Мобилка: не создавать внутренний overflow-scroll — пусть прокручивается `main` (как на Overview).
   * В активном чате ассистента не используется.
   */
  pageScroll?: boolean;
  showQuickActions?: boolean;
}

/** Треки стартового экрана ассистента — совпадают с основными разделами LifeKPI */
const MOBILE_QUICK_IDS = ["tasks", "calendar", "habits", "goals"] as const;

const MOBILE_QUICK_EMOJI: Record<(typeof MOBILE_QUICK_IDS)[number], string> = {
  tasks: "✅",
  calendar: "📅",
  habits: "🧠",
  goals: "🎯",
};

export default function RuixenMoonChat({
  onSendMessage,
  onQuickActionSelect,
  placeholder = "Type your request...",
  title,
  subtitle,
  onOpenChatHistory,
  pageScroll = false,
  showQuickActions = true,
}: RuixenMoonChatProps) {
  const { language } = useLanguage();
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 640);
  useEffect(() => { const update = () => setIsMobile(window.innerWidth < 640); window.addEventListener('resize', update); return () => window.removeEventListener('resize', update); }, []);
  const labels: Record<string, string> = language === 'en' ? {
    'assistant.mobile.quickSectionTitle':'Choose a track', 'assistant.mobile.heroLine2':'What shall we do today?',
    'assistant.mobile.placeholderShort':'Describe it in your own words…', 'assistant.mobile.chatHistory':'Chat history',
    'assistant.mobile.quick.tasks.label':'Tasks', 'assistant.mobile.quick.calendar.label':'Calendar',
    'assistant.mobile.quick.habits.label':'Habits', 'assistant.mobile.quick.goals.label':'Goals',
  } : {
    'assistant.mobile.quickSectionTitle':'Выбери трек', 'assistant.mobile.heroLine2':'Что сделаем сегодня?',
    'assistant.mobile.placeholderShort':'Опиши своими словами…', 'assistant.mobile.chatHistory':'История чата',
    'assistant.mobile.quick.tasks.label':'Задачи', 'assistant.mobile.quick.calendar.label':'Календарь',
    'assistant.mobile.quick.habits.label':'Привычки', 'assistant.mobile.quick.goals.label':'Цели',
  };
  const [message, setMessage] = useState("");
  const [pendingImage, setPendingImage] = useState<{ dataUrl: string; name: string } | null>(null);
  const [imageProcessing, setImageProcessing] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  /** Отмена чтения в фоне (пользователь убрал превью до onload) */
  const imageReadCancelledRef = useRef(false);
  const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
  const [mode] = useState<'chat' | 'search' | 'knowledge'>('chat');
  const { textareaRef, adjustHeight } = useAutoResizeTextarea({
    minHeight: 56,
    maxHeight: 150,
  });

  // This preview has no account or database connection.
  const todayTasksCount = 0;
  const completedHabitsToday = 0;
  // Функции для правильного склонения
  const getTaskWord = (count: number) => {
    if (language === 'en') {
      return count === 1 ? 'task' : 'tasks';
    }
    if (count === 1) return 'задача';
    if (count >= 2 && count <= 4) return 'задачи';
    return 'задач';
  };

  const getHabitWord = (count: number) => {
    if (language === 'en') {
      return count === 1 ? 'habit marked' : 'habits marked';
    }
    if (count === 1) return 'привычка отмечена';
    if (count >= 2 && count <= 4) return 'привычки отмечены';
    return 'привычек отмечено';
  };

  const formatFocusTime = (minutes: number) => {
    if (language === 'en') {
      if (minutes === 0) return '0 minutes';
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      if (hours === 0) {
        return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
      }
      if (mins === 0) {
        return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
      }
      return `${hours} ${hours === 1 ? 'hour' : 'hours'} ${mins} ${mins === 1 ? 'minute' : 'minutes'}`;
    }
    if (minutes === 0) return '0 минут';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) {
      return `${minutes} ${minutes === 1 ? 'минута' : minutes < 5 ? 'минуты' : 'минут'}`;
    }
    if (mins === 0) {
      return `${hours} ${hours === 1 ? 'час' : hours < 5 ? 'часа' : 'часов'}`;
    }
    return `${hours} ${hours === 1 ? 'час' : hours < 5 ? 'часа' : 'часов'} ${mins} ${mins === 1 ? 'минута' : mins < 5 ? 'минуты' : 'минут'}`;
  };

  const revokeBlobPreview = (url: string | undefined) => {
    if (url?.startsWith("blob:")) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        /* ignore */
      }
    }
  };

  const onImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    setAttachError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setAttachError(language === "en" ? "Please choose an image file." : "Выберите файл изображения.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setAttachError(language === "en" ? "Image is too large (max 4 MB)." : "Файл слишком большой (макс. 4 МБ).");
      return;
    }

    imageReadCancelledRef.current = false;
    const blobUrl = URL.createObjectURL(file);
    setPendingImage((prev) => {
      revokeBlobPreview(prev?.dataUrl);
      return { dataUrl: blobUrl, name: file.name };
    });
    setImageProcessing(true);

    const loadStartedAt = Date.now();
    /** Минимальное время затемнения, чтобы на мелких файлах не мигало */
    const MIN_SPINNER_MS = 240;

    const finishWithDataUrl = (dataUrl: string, name: string) => {
      const elapsed = Date.now() - loadStartedAt;
      const wait = Math.max(0, MIN_SPINNER_MS - elapsed);
      window.setTimeout(() => {
        if (imageReadCancelledRef.current) {
          revokeBlobPreview(blobUrl);
          return;
        }
        revokeBlobPreview(blobUrl);
        setPendingImage({ dataUrl, name });
        setImageProcessing(false);
      }, wait);
    };

    const startRead = () => {
      const reader = new FileReader();
      reader.onload = () => {
        if (imageReadCancelledRef.current) {
          revokeBlobPreview(blobUrl);
          return;
        }
        finishWithDataUrl(String(reader.result), file.name);
      };
      reader.onerror = () => {
        revokeBlobPreview(blobUrl);
        if (!imageReadCancelledRef.current) {
          setAttachError(language === "en" ? "Could not read the image." : "Не удалось прочитать изображение.");
        }
        setPendingImage(null);
        setImageProcessing(false);
      };
      reader.readAsDataURL(file);
    };

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        startRead();
      });
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSendMessage || imageProcessing) return;
    const text = message.trim();
    if (!text && !pendingImage) return;
    const payload =
      text ||
      (language === "en" ? "Please help with this image." : "Помоги с этим изображением.");
    try {
      const accepted = await onSendMessage(
        payload,
        pendingImage
          ? { imageDataUrl: pendingImage.dataUrl, imageName: pendingImage.name }
          : undefined,
      );
      if (accepted === false) return;
    } catch {
      return;
    }
    setMessage("");
    setPendingImage((prev) => {
      revokeBlobPreview(prev?.dataUrl);
      return null;
    });
    setImageProcessing(false);
    setAttachError(null);
    adjustHeight(true);
  };

  const tp = (key: string) => labels[key] || "";
  const heading = title ?? tp("assistant.mobile.heroLine2");
  const accent = language === "en" ? "today?" : "сегодня?";
  const accentIndex = heading.toLocaleLowerCase().lastIndexOf(accent);
  const headingContent = accentIndex < 0 ? heading : <>
    {heading.slice(0, accentIndex)}<span className="text-[#4169FF]">{heading.slice(accentIndex, accentIndex + accent.length)}</span>{heading.slice(accentIndex + accent.length)}
  </>;

  const quickTracksList = (
    <>
      <div className="mt-3 flex flex-col gap-2 sm:grid sm:grid-cols-2">
        {MOBILE_QUICK_IDS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              if (onQuickActionSelect) {
                onQuickActionSelect(id);
                return;
              }
              const prompt = language === "en"
                ? ({ tasks: "Help me organize my tasks", calendar: "Help me plan my week", habits: "Help me build a habit", goals: "Help me plan my goals" })[id]
                : ({ tasks: "Помоги разобрать задачи", calendar: "Помоги спланировать неделю", habits: "Помоги сформировать привычку", goals: "Помоги разобраться с целями" })[id];
              setMessage(prompt);
              textareaRef.current?.focus();
            }}
            className="flex w-full cursor-pointer items-center min-h-11 gap-3 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-left transition-colors hover:bg-gray-50 dark:hover:bg-slate-800 active:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:hover:bg-gray-700/80 dark:active:bg-gray-700/80 sm:min-w-0 sm:flex-1 sm:gap-2 sm:px-2.5"
          >
            <span className="shrink-0 text-base" aria-hidden>
              {MOBILE_QUICK_EMOJI[id]}
            </span>
            <span className="flex-1 text-sm font-medium leading-snug text-gray-900 dark:text-slate-100 dark:text-white sm:truncate sm:text-sm">
              {tp(`assistant.mobile.quick.${id}.label` as "assistant.placeholder")}
            </span>
            <ChevronRight
              className="h-5 w-5 shrink-0 text-gray-400 dark:text-slate-400 dark:text-gray-500"
              aria-hidden
            />
          </button>
        ))}
      </div>
    </>
  );

  if (isMobile) {
    return (
      <div
        className={cn(
          "text-[0.9rem] w-full flex flex-col",
          pageScroll ? "min-h-0" : "min-h-0 flex-1",
        )}
      >
        <div
          className={cn(
            "w-full max-w-lg mx-auto flex flex-col",
            pageScroll
              ? ""
              : "flex-1 min-h-0 overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch] scrollbar-thin scrollbar-track-transparent scrollbar-thumb-gray-300 hover:scrollbar-thumb-gray-400 dark:scrollbar-thumb-gray-700 dark:hover:scrollbar-thumb-gray-600",
          )}
          style={{
            paddingBottom: pageScroll
              ? 0
              : "max(2.75rem, calc(1.25rem + env(safe-area-inset-bottom, 0px)))",
          }}
        >
          <div className={cn("mb-9 text-center", !pageScroll && "mt-12")}>
            <h1 className="text-balance text-[clamp(2.25rem,9vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.035em] text-slate-950 dark:text-slate-100">
              {headingContent}
            </h1>
            <p className="mt-5 text-pretty text-base leading-relaxed text-slate-600 dark:text-slate-300">{subtitle}</p>
          </div>

          <div className="relative flex w-full flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 transition-colors focus-within:border-blue-400">

            <form onSubmit={handleSubmit} className="w-full">
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={onImageFileChange}
              />
              <div className="overflow-hidden rounded-xl bg-white dark:bg-slate-900">
                {(pendingImage || imageProcessing) && (
                  <div className="px-3 pt-3">
                    <div
                      className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-gray-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm dark:border-gray-600 dark:bg-gray-950 sm:h-24 sm:w-24"
                      aria-label={pendingImage?.name || (language === "en" ? "Image" : "Изображение")}
                    >
                      {pendingImage ? (
                        <img
                          src={pendingImage.dataUrl}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                      {imageProcessing && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50 dark:bg-black/55">
                          <Loader2
                            className="h-6 w-6 animate-spin text-white drop-shadow sm:h-7 sm:w-7"
                            aria-hidden
                          />
                        </div>
                      )}
                      {pendingImage ? (
                        <button
                          type="button"
                          onClick={() => {
                            imageReadCancelledRef.current = true;
                            setPendingImage((prev) => {
                              revokeBlobPreview(prev?.dataUrl);
                              return null;
                            });
                            setImageProcessing(false);
                            setAttachError(null);
                          }}
                          className="absolute right-1 top-1 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-gray-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 shadow-md ring-1 ring-black/5 transition-colors hover:bg-gray-50 dark:hover:bg-slate-800 dark:border-gray-600 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-white"
                          aria-label={language === "en" ? "Remove image" : "Убрать изображение"}
                        >
                          <X className="h-3 w-3" strokeWidth={2.25} />
                        </button>
                      ) : null}
                    </div>
                  </div>
                )}
                <Textarea
                  ref={textareaRef}
                  value={message}
                  aria-label={language === "en" ? "Message" : "Сообщение"}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    adjustHeight();
                  }}
                  placeholder={
                    mode === "search"
                      ? language === "en"
                        ? "Search..."
                        : "Поиск..."
                      : mode === "knowledge"
                        ? language === "en"
                          ? "Search knowledge base..."
                          : "Поиск в базе знаний..."
                        : tp("assistant.mobile.placeholderShort")
                  }
                  className={cn(
                    "w-full resize-none border-none outline-none",
                    "bg-transparent text-gray-900 dark:text-slate-100 dark:text-white",
                    "focus-visible:ring-0 focus-visible:ring-offset-0",
                    "placeholder:text-gray-400 dark:placeholder:text-slate-400 dark:placeholder:text-neutral-400",
                    "min-h-[80px] px-3 py-3 text-base leading-relaxed",
                    (pendingImage || imageProcessing) && "min-h-[72px] pt-2",
                  )}
                  style={{ overflow: "hidden" }}
                />
                {attachError ? (
                  <p className="px-3 pb-1 text-xs text-red-600 dark:text-red-400 dark:text-red-400">{attachError}</p>
                ) : null}
                <div className="flex items-center justify-between gap-2 px-3 pb-3 pt-0">
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#4169FF]/5 text-[#4169FF] transition-colors hover:bg-[#4169FF]/10 dark:bg-blue-400/10 dark:text-blue-400"
                    aria-label={language === "en" ? "Attach image" : "Прикрепить изображение"}
                    title={language === "en" ? "Attach image" : "Прикрепить изображение"}
                  >
                    <Image className="h-5 w-5" />
                  </button>
                  <Button
                    type="submit"
                    disabled={imageProcessing || (!message.trim() && !pendingImage)}
                    className={cn(
                      "relative flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-lg p-2 shadow-md transition-opacity",
                      !imageProcessing && (message.trim() || pendingImage)
                        ? "bg-[#4169FF] text-white hover:bg-blue-700"
                        : "cursor-not-allowed bg-gray-300 dark:bg-slate-700 text-gray-500 dark:text-slate-400 dark:bg-gray-700 dark:text-gray-400"
                    )}
                    style={{ zIndex: 0 }}
                  >
                    {!imageProcessing && (message.trim() || pendingImage) ? (
                      <div className="pointer-events-none absolute inset-0 z-0 rounded-lg bg-gradient-to-tr from-white/0 to-white opacity-30 mix-blend-hard-light" />
                    ) : null}
                    <ArrowRight className="relative z-10 w-3.5 h-3.5" />
                    <span className="sr-only">{language === "en" ? "Send" : "Отправить"}</span>
                  </Button>
                </div>
              </div>
            </form>

            {onOpenChatHistory && (
              <button
                type="button"
                onClick={onOpenChatHistory}
                className="mt-4 w-full text-center text-sm font-semibold text-[#4169FF] dark:text-blue-400 py-2 active:opacity-80"
              >
                {tp("assistant.mobile.chatHistory")}
              </button>
            )}
          </div>

          {/* Отдельно от карточки с заливкой — только заголовок и список */}
          {showQuickActions && <div className="mt-1 w-full px-3 pt-5 pb-[max(3.5rem,calc(1rem+env(safe-area-inset-bottom,0px)))]">
            {quickTracksList}
          </div>}
        </div>
      </div>
    );
  }

  return (
    <div className="text-[0.9rem] sm:text-[0.9rem]">
    <div
      className={cn(
        "relative w-full flex flex-col items-center justify-start",
        pageScroll ? "min-h-0" : "h-screen overflow-hidden pt-12 sm:pt-16",
      )}
    >
      {/* Input Box Section with Title */}
      <div className="mx-auto w-full px-4 sm:px-0">
        {/* AI Title */}
          <div className="mb-9 text-center">
            <div className="flex flex-col items-center">
              <h1 className="text-balance text-[clamp(2.25rem,9vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.035em] text-slate-950 dark:text-slate-100 sm:text-[clamp(3rem,4.2vw,3.5rem)]">
                {headingContent}
              </h1>
              <p className="mt-5 text-pretty text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:mt-6 sm:text-lg">
                {subtitle ?? (
                  <>
                    {language === 'en' ? 'You have ' : 'У вас '}
                    <span className="px-1.5 py-0.5 rounded text-xs bg-blue-100 dark:bg-blue-900/40 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 dark:text-blue-300 font-medium">
                      {todayTasksCount} {getTaskWord(todayTasksCount)}
                    </span>
                    {language === 'en' ? ', ' : ', '}
                    <span className="px-1.5 py-0.5 rounded text-xs bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 font-medium">
                      {completedHabitsToday} {getHabitWord(completedHabitsToday)}
                    </span>
                    .
                  </>
                )}
              </p>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="mx-auto w-full">
          <div className="relative w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 transition-colors focus-within:border-blue-400">
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={onImageFileChange}
            />
            {(pendingImage || imageProcessing) && (
              <div className="border-b border-gray-200/80 dark:border-slate-700 px-3 pt-3 dark:border-gray-700">
                <div
                  className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-gray-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm dark:border-gray-600 dark:bg-gray-950 sm:h-24 sm:w-24"
                  aria-label={pendingImage?.name || (language === "en" ? "Image" : "Изображение")}
                >
                  {pendingImage ? (
                    <img
                      src={pendingImage.dataUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                  {imageProcessing && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 dark:bg-black/55">
                      <Loader2
                        className="h-6 w-6 animate-spin text-white drop-shadow sm:h-7 sm:w-7"
                        aria-hidden
                      />
                    </div>
                  )}
                  {pendingImage ? (
                    <button
                      type="button"
                      onClick={() => {
                        imageReadCancelledRef.current = true;
                        setPendingImage((prev) => {
                          revokeBlobPreview(prev?.dataUrl);
                          return null;
                        });
                        setImageProcessing(false);
                        setAttachError(null);
                      }}
                      className="absolute right-1 top-1 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-gray-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 shadow-md ring-1 ring-black/5 transition-colors hover:bg-gray-50 dark:hover:bg-slate-800 dark:border-gray-600 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-white"
                      aria-label={language === "en" ? "Remove image" : "Убрать изображение"}
                    >
                      <X className="h-3 w-3" strokeWidth={2.25} />
                    </button>
                  ) : null}
                </div>
              </div>
            )}
            <Textarea
              ref={textareaRef}
              value={message}
              aria-label={language === "en" ? "Message" : "Сообщение"}
              onChange={(e) => {
                setMessage(e.target.value);
                adjustHeight();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && !window.matchMedia('(pointer: coarse)').matches) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder={
                mode === 'search' 
                  ? (language === 'en' ? 'Search...' : 'Поиск...')
                  : mode === 'knowledge'
                  ? (language === 'en' ? 'Search knowledge base...' : 'Поиск в базе знаний...')
                  : placeholder
              }
              className={cn(
                "w-full resize-none border-none outline-none",
                "bg-transparent text-gray-900 dark:text-slate-100 dark:text-white",
                "focus-visible:ring-0 focus-visible:ring-offset-0",
                "placeholder:text-gray-400 dark:placeholder:text-slate-400 dark:placeholder:text-neutral-400",
                "min-h-[88px] px-4 py-4 text-base leading-relaxed",
                (pendingImage || imageProcessing) && "min-h-[72px] pt-2"
              )}
              style={{ overflow: "hidden" }}
            />
            {attachError ? (
              <p className="px-3 pb-1 text-xs text-red-600 dark:text-red-400 dark:text-red-400">{attachError}</p>
            ) : null}

            {/* Footer Buttons */}
            <div className="relative flex items-center justify-between gap-2 p-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#4169FF]/5 text-[#4169FF] transition-colors hover:bg-[#4169FF]/10 dark:bg-blue-400/10 dark:text-blue-400"
                  aria-label={language === "en" ? "Attach image" : "Прикрепить изображение"}
                  title={language === "en" ? "Attach image" : "Прикрепить изображение"}
                >
                  <Image className="h-5 w-5" />
                </button>
              </div>
              {onOpenChatHistory ? (
                <button
                  type="button"
                  onClick={onOpenChatHistory}
                  className="absolute left-1/2 -translate-x-1/2 text-sm font-semibold text-[#4169FF] dark:text-blue-400 py-2 px-1 rounded-lg transition-opacity hover:opacity-90 active:opacity-80"
                >
                  {tp("assistant.mobile.chatHistory")}
                </button>
              ) : null}
              <div className="flex items-center gap-1.5">
                <Button
                  type="submit"
                  disabled={imageProcessing || (!message.trim() && !pendingImage)}
                  className={cn(
                    "relative flex h-9 w-9 items-center justify-center gap-1.5 overflow-hidden rounded-lg p-2 transition-opacity shadow-md",
                    !imageProcessing && (message.trim() || pendingImage)
                      ? "bg-[#4169FF] text-white hover:bg-blue-700"
                      : "bg-gray-300 dark:bg-slate-700 dark:bg-gray-700 text-gray-500 dark:text-slate-400 dark:text-gray-400 cursor-not-allowed"
                  )}
                  style={{ zIndex: 0 }}
                >
                  {!imageProcessing && (message.trim() || pendingImage) ? (
                    <div className="pointer-events-none absolute inset-0 z-0 rounded-lg bg-gradient-to-tr from-white/0 to-white opacity-30 mix-blend-hard-light" />
                  ) : null}
                  <ArrowRight className="relative z-10 w-3.5 h-3.5" />
                  <span className="sr-only">{language === "en" ? "Send" : "Отправить"}</span>
                </Button>
              </div>
            </div>
          </div>
        </form>

        {/* Те же треки, что на мобильном: вертикальный список карточек */}
        {showQuickActions && <div className="mt-6 hidden w-full px-3 pt-2 pb-10 sm:block">{quickTracksList}</div>}
        </div>
      </div>
    </div>
  );
}
