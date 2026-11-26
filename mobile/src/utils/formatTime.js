const pad = (n) => String(n).padStart(2, '0');

// "14:05" for today, "Yesterday" for yesterday, "12/11" (day/month) otherwise.
export function formatTime(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();

  const isSameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

  if (isSameDay(date, now)) {
    return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(date, yesterday)) {
    return 'Yesterday';
  }

  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
}

// Always "HH:MM", used inside chat bubbles.
export function formatClock(timestamp) {
  const date = new Date(timestamp);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
