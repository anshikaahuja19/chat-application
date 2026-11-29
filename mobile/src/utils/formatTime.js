const pad = (n) => String(n).padStart(2, '0');

const isSameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

const daysAgo = (date) => {
  const startOf = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((startOf(new Date()) - startOf(date)) / 86400000);
};

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Always "HH:MM". Used inside chat bubbles.
export function formatClock(timestamp) {
  const date = new Date(timestamp);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// Chat list: "14:05" today, "Yesterday", weekday within a week, else "12/11/26".
export function formatTime(timestamp) {
  const date = new Date(timestamp);
  const days = daysAgo(date);
  if (days === 0) return formatClock(timestamp);
  if (days === 1) return 'Yesterday';
  if (days < 7) return WEEKDAYS[date.getDay()];
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${String(date.getFullYear()).slice(-2)}`;
}

// Separator between days in a chat: "Today", "Yesterday", "Monday", "12 November 2026".
export function formatDay(timestamp) {
  const date = new Date(timestamp);
  const days = daysAgo(date);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return WEEKDAYS[date.getDay()];
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
}

export const isSameDayAs = (a, b) => isSameDay(new Date(a), new Date(b));

// Chat header: "last seen today at 14:05", "last seen yesterday at 09:30"...
export function formatLastSeen(timestamp) {
  if (!timestamp) return 'offline';
  const days = daysAgo(new Date(timestamp));
  const clock = formatClock(timestamp);
  if (days === 0) return `last seen today at ${clock}`;
  if (days === 1) return `last seen yesterday at ${clock}`;
  return `last seen ${formatTime(timestamp)} at ${clock}`;
}
