import type { ReactNode } from "react";
import Link from "next/link";

export function ContactButton({ children, variant = "primary", href = "/podbor" }: { children: ReactNode; variant?: "primary" | "text"; href?: string }) {
  return <Link className={variant === "text" ? "text-button" : "button"} href={href}>{children}</Link>;
}
