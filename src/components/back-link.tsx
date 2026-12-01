"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Botón «volver» grande y fácil de pulsar (44 px de alto).
 * Con `preferHistory`, vuelve a la pantalla anterior si se llegó desde dentro de la app;
 * si no (enlace directo, notificación…), va a `href`.
 */
export function BackLink({ href, children, preferHistory = false, className = "" }: {
  href: string;
  children: ReactNode;
  preferHistory?: boolean;
  className?: string;
}) {
  const router = useRouter();
  return (
    <Link
      href={href}
      onClick={(e) => {
        if (!preferHistory) return;
        const fromApp = typeof document !== "undefined" && document.referrer.startsWith(window.location.origin);
        if (fromApp && window.history.length > 1) {
          e.preventDefault();
          router.back();
        }
      }}
      className={`inline-flex h-11 max-w-full items-center gap-1.5 rounded-full border border-line bg-card pl-2.5 pr-4 text-[15px] font-semibold text-fg transition active:scale-95 hover:border-accent ${className}`}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
        <path d="M15 18l-6-6 6-6" />
      </svg>
      <span className="truncate">{children}</span>
    </Link>
  );
}
