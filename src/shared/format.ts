const decimal = new Intl.NumberFormat("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const day = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short" });
const hour = new Intl.DateTimeFormat("es-CO", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

export const number = (value: number) => decimal.format(value);
export const seconds = (ms: number | null) => (ms === null ? "—" : `${number(ms / 1000)} s`);
export const gigabytes = (mb: number) => number(mb / 1024);

/** 750000 → "12:30" */
export function clock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const parts = [Math.floor(total / 60) % 60, total % 60].map((part) => String(part).padStart(2, "0"));
  const hours = Math.floor(total / 3600);
  return hours ? `${hours}:${parts.join(":")}` : `${Number(parts[0])}:${parts[1]}`;
}

export function practiceTime(ms: number): string {
  const minutes = Math.round(ms / 60_000);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export function when(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const same = (other: Date) => date.toDateString() === other.toDateString();
  const label = same(now) ? "Hoy" : same(yesterday) ? "Ayer" : day.format(date);
  return `${label} · ${hour.format(date)}`;
}

export const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
