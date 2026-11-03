"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function HomeLink({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  const pathname = usePathname();
  return <Link href="/" className={className} aria-label={label} onClick={event => {
    if (pathname !== "/" || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (window.location.hash) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    window.scrollTo({ top: 0, behavior: "instant" });
  }}>{children}</Link>;
}
