export function toChatDayKey(input: Date | string | undefined): string {
  if (!input) return "unknown";
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return "unknown";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatChatDateLabel(input: Date | string | undefined): string {
  if (!input) return "Hari Ini";
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return "Hari Ini";

  const now = new Date();
  const todayKey = toChatDayKey(now);

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayKey = toChatDayKey(yesterday);

  const targetKey = toChatDayKey(d);
  if (targetKey === todayKey) return "Hari Ini";
  if (targetKey === yesterdayKey) return "Kemarin";

  if (d.getFullYear() === now.getFullYear()) {
    return d.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
  }

  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export interface MessageDateGroup<T> {
  dayKey: string;
  label: string;
  items: T[];
}

export function groupMessagesByDate<T>(
  messages: T[],
  getDate: (item: T) => Date | string | undefined
): MessageDateGroup<T>[] {
  const groups: MessageDateGroup<T>[] = [];
  const indexByKey = new Map<string, number>();

  for (const item of messages) {
    const rawDate = getDate(item);
    const dayKey = toChatDayKey(rawDate);
    const existingIdx = indexByKey.get(dayKey);

    if (existingIdx !== undefined) {
      groups[existingIdx].items.push(item);
    } else {
      indexByKey.set(dayKey, groups.length);
      groups.push({
        dayKey,
        label: formatChatDateLabel(rawDate),
        items: [item],
      });
    }
  }

  return groups;
}
