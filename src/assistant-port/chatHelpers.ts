// Utility helpers for chat history grouping and timestamps

export type Chat = {
  id: string;
  title: string | null;
  lastMessage: string;
  messageCount?: number;
  createdAt?: string;
  updatedAt?: string; // ISO string
  pinned?: boolean;
  archived?: boolean;
  tags?: string[];
};

export type ChatGroup = {
  label: string;
  chats: Chat[];
};

export function formatChatTimestamp(dateString?: string): string {
  if (!dateString) return 'Только что';
  const now = new Date();
  const then = new Date(dateString);
  const diffMs = now.getTime() - then.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Только что';
  if (diffMins < 60) return `${diffMins} мин назад`;
  if (diffHours < 24) return `${diffHours} ч назад`;
  if (diffDays < 7) return `${diffDays} дн назад`;

  // e.g. 13 окт
  return then.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

export function groupChatsByDate(chats: Chat[]): ChatGroup[] {
  const now = new Date();
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const today = startOfDay(now).getTime();
  const yesterday = startOfDay(new Date(now.getTime() - 86400000)).getTime();
  const last7 = startOfDay(new Date(now.getTime() - 86400000 * 7)).getTime();
  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

  const buckets: Record<string, Chat[]> = {
    Сегодня: [],
    Вчера: [],
    'Последние 7 дней': [],
    'Этот месяц': [],
  };

  const monthBuckets = new Map<string, Chat[]>();

  chats.forEach((chat) => {
    const updatedAt = chat.updatedAt ? new Date(chat.updatedAt) : new Date();
    const ts = startOfDay(updatedAt).getTime();

    if (ts >= today) {
      buckets['Сегодня'].push(chat);
    } else if (ts >= yesterday) {
      buckets['Вчера'].push(chat);
    } else if (ts >= last7) {
      buckets['Последние 7 дней'].push(chat);
    } else if (ts >= startOfThisMonth) {
      buckets['Этот месяц'].push(chat);
    } else {
      const monthLabel = updatedAt.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
      if (!monthBuckets.has(monthLabel)) monthBuckets.set(monthLabel, []);
      monthBuckets.get(monthLabel)!.push(chat);
    }
  });

  const groups: ChatGroup[] = [];
  Object.entries(buckets).forEach(([label, list]) => {
    if (list.length) groups.push({ label, chats: list });
  });
  monthBuckets.forEach((list, label) => {
    if (list.length) groups.push({ label, chats: list });
  });

  // sort each group by updatedAt desc by default
  groups.forEach((g) => {
    g.chats.sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime());
  });

  return groups;
}


