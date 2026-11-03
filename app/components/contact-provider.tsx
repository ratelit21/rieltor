"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { usePathname } from "next/navigation";
import { ContactForm, type ContactProperty } from "./contact-form";
import { ContactCall } from "./contact-call";

type ContactContextValue = { openContact: (slug?: string) => void; completeContact: () => void };
const ContactContext = createContext<ContactContextValue | null>(null);

export function useContact() {
  const value = useContext(ContactContext);
  if (!value) throw new Error("ContactProvider is required");
  return value;
}

export function ContactProvider({ children, properties }: { children: ReactNode; properties: ContactProperty[] }) {
  const pathname = usePathname();
  const currentProperty = properties.find(item => pathname.split("/").filter(Boolean).at(-1) === item.slug)?.slug;
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const scroll = useRef(0);
  const [active, setActive] = useState<{ slug?: string } | null>(null);
  const [notice, setNotice] = useState(false);
  const property = active?.slug ? properties.find(item => item.slug === active.slug) : null;
  const openContact = useCallback((slug?: string) => {
    trigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    scroll.current = window.scrollY;
    setNotice(false);
    setActive({ slug: slug ?? currentProperty });
  }, [currentProperty]);
  const completeContact = useCallback(() => {
    dialog.current?.close();
    setNotice(true);
  }, []);
  const value = useMemo(() => ({ openContact, completeContact }), [openContact, completeContact]);
  useEffect(() => {
    if (!active) return;
    dialog.current?.showModal();
    heading.current?.focus({ preventScroll: true });
  }, [active]);
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(false), 6500);
    return () => clearTimeout(timeout);
  }, [notice]);
  function restorePage() {
    setActive(null);
    trigger.current?.focus({ preventScroll: true });
    window.scrollTo({ top: scroll.current, behavior: "instant" });
  }
  return (
    <ContactContext.Provider value={value}>
      {children}
      <dialog ref={dialog} className="contact-dialog" aria-labelledby="contact-dialog-title" aria-describedby="contact-dialog-description" onClose={restorePage} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <div className="contact-dialog-surface"><div className="contact-dialog-top"><p className="eyebrow">Личный риелтор · Уфа</p><button className="icon-button" type="button" aria-label="Закрыть форму" onClick={() => dialog.current?.close()}><X aria-hidden="true" /></button></div>
          <h2 id="contact-dialog-title" ref={heading} tabIndex={-1}>Связаться с риелтором</h2>
          <ContactCall />
          <p id="contact-dialog-description">Или оставьте контакт — я свяжусь с вами.</p>
          {active && <ContactForm key={active.slug ?? "general"} property={property} onComplete={completeContact} />}
        </div>
      </dialog>
      {notice && <div className="contact-status" role="status"><span>Демонстрация: форма закрыта. Заявка не отправлена.</span><button className="icon-button" type="button" aria-label="Закрыть уведомление" onClick={() => setNotice(false)}><X aria-hidden="true" /></button></div>}
    </ContactContext.Provider>
  );
}
