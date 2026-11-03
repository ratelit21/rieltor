"use client";

import type { ReactNode } from "react";
import { useContact } from "./contact-provider";

export function ContactButton({ children, className = "button", propertySlug, id }: { children: ReactNode; className?: string; propertySlug?: string; id?: string }) {
  const { openContact } = useContact();
  return <button type="button" id={id} className={className} onClick={() => openContact(propertySlug)}>{children}</button>;
}
