import type { ButtonHTMLAttributes, ReactNode } from "react";

const ICONS = {
  mic: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM6 11a6 6 0 0 0 12 0M12 17v4",
  micOff: "M9 9v2a3 3 0 0 0 5 2M15 10V6a3 3 0 0 0-6-.500M6 11a6 6 0 0 0 9.500 4.900M18 11v1M12 17v4M4 4l16 16",
  history: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM12 8v4l3 2",
  progress: "M4 17c3 0 3-5 6-5s3 2 5 0 2-6 5-6",
  settings: "M4 8h9M17 8h3M4 16h3M11 16h9M15 6v4M9 14v4",
  search: "M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM16 16l4 4",
  play: "M8 5.500v13l10-6.500Z",
  check: "M6 12.500l4 4 8-9",
  stop: "M8 8h8v8H8Z",
} as const;

export function Icon({ name, size = 18 }: { name: keyof typeof ICONS; size?: number }) {
  const solid = name === "play" || name === "stop";
  return (
    <svg
      aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={solid ? "currentColor" : "none"}
      stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="shrink-0"
    >
      <path d={ICONS[name]} />
    </svg>
  );
}

export const card = "rounded-[28px] border border-line bg-card";

export function Card({ title, children, className = "" }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`${card} p-6 ${className}`}>
      {title && <h2 className="mb-4 text-lg font-semibold">{title}</h2>}
      {children}
    </section>
  );
}

const STYLES = {
  main: "bg-mint text-on-mint font-semibold hover:brightness-110",
  danger: "bg-coral text-on-mint font-semibold hover:brightness-110",
  line: "border border-mint-line text-text hover:bg-raised",
  warn: "border border-coral-line text-coral hover:bg-coral-deep",
};

export const buttonStyle = (kind: keyof typeof STYLES) =>
  `inline-flex items-center justify-center gap-2.5 rounded-full px-6 py-3 transition disabled:bg-raised disabled:text-dim ${STYLES[kind]}`;

export function Button({ kind = "main", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: keyof typeof STYLES }) {
  return <button type="button" className={`${buttonStyle(kind)} ${className}`} {...props} />;
}

export function Heading({ over, title, children }: { over: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs tracking-widest text-dim uppercase">{over}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Stat({ value, label, tone = "" }: { value: string; label: string; tone?: string }) {
  return (
    <div className={`${card} px-5 py-6`}>
      <dd className={`font-mono text-2xl ${tone}`}>{value}</dd>
      <dt className="mt-2 text-sm text-soft">{label}</dt>
    </div>
  );
}

/** A group of options where only one is active. */
export function Options<T extends string | number>({ label, options, value, onChange }: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap rounded-3xl border border-line p-1">
      {options.map((option) => (
        <button
          key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}
          className="rounded-full px-4 py-2 text-soft aria-pressed:bg-mint aria-pressed:font-semibold aria-pressed:text-on-mint"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Notice({ children, tone = "soft" }: { children: ReactNode; tone?: "soft" | "coral" }) {
  const alert = tone === "coral";
  return (
    <p role={alert ? "alert" : "status"} className={`${card} px-6 py-5 ${alert ? "border-coral-line text-coral" : "text-soft"}`}>
      {children}
    </p>
  );
}

export const errorText = (error: unknown) => (error instanceof Error ? error.message : "Algo falló.");
