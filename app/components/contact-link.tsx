"use client";

import type { ReactNode } from "react";
import { useContact } from "./contact-provider";

export function ContactButton({ children, className = "button", propertySlug, id, label }: { children: ReactNode; className?: string; propertySlug?: string; id?: string; label?: string }) {
  const { openContact } = useContact();
  return <button type="button" id={id} className={className} aria-haspopup="dialog" aria-label={label} onClick={() => openContact(propertySlug)}>{children}</button>;
}
