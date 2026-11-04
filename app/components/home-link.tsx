"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { cancelSectionNavigation, startSectionNavigation } from "../lib/section-navigation";

export function HomeLink({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  const pathname = usePathname().replace(/\/$/, "") || "/";
  const router = useRouter();
  return <Link href="/" className={className} aria-label={label} onClick={event => {
    if (pathname !== "/" || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    cancelSectionNavigation();
    event.preventDefault();
    if (window.location.hash) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }} onNavigate={event => {
    event.preventDefault();
    startSectionNavigation("/", () => router.push("/", { scroll: false }));
  }}>{children}</Link>;
}
