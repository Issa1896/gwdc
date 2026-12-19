import { cn } from "@/lib/utils";

export interface LogoProps {
  className?: string;
  compact?: boolean;
  /** Exibe o logotipo completo vertical com slogan ("Conectando pessoas, transformando ideias"). */
  full?: boolean;
  /** Variante de contraste para fundos escuros (ex: footer e painéis navy). */
  variant?: "auto" | "dark";
}

/** Logotipo oficial GW Digital Company (GWDC). */
export function Logo({ className, compact = false, full = false, variant = "auto" }: LogoProps) {
  if (full) {
    return (
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-2xl p-3 transition-colors",
          variant === "dark"
            ? "bg-white/95 shadow-md ring-1 ring-white/20"
            : "bg-white/90 dark:bg-white/95 dark:shadow-sm",
          className,
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/gwdc-logo.png"
          alt="GW Digital Company — Conectando pessoas, transformando ideias"
          width={220}
          height={143}
          className="h-auto w-44 object-contain sm:w-52"
        />
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "inline-flex h-10 shrink-0 items-center justify-center rounded-xl px-1.5 py-1 transition-colors",
          variant === "dark"
            ? "bg-white/95 shadow-xs ring-1 ring-white/20"
            : "bg-white shadow-xs ring-1 ring-border/70 dark:bg-white/95",
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/gwdc-mark.png"
          alt="GW Digital Company"
          width={56}
          height={28}
          className="h-7 w-auto object-contain"
        />
      </span>
      {!compact && (
        <span className="leading-tight">
          <span
            className={cn(
              "block font-display text-sm font-extrabold tracking-tight sm:text-base",
              variant === "dark" ? "text-white" : "text-ink",
            )}
          >
            <span className="text-brand-600 dark:text-brand-400">GW</span> DIGITAL
          </span>
          <span
            className={cn(
              "block text-[10px] font-semibold tracking-[0.26em] uppercase",
              variant === "dark" ? "text-navy-200" : "text-ink-muted",
            )}
          >
            Company
          </span>
        </span>
      )}
    </span>
  );
}
