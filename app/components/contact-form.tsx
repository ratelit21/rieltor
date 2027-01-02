"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Send } from "lucide-react";

export type ContactProperty = { slug: string; title: string; complex: string };

export function ContactForm({ property, onComplete }: { property?: ContactProperty | null; onComplete: () => void }) {
  const id = useId();
  const contactInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const contact = String(new FormData(form).get("contact") ?? "").trim();
    const digits = contact.replace(/\D/g, "");
    const phone = /^[+\d\s()\-]+$/.test(contact) && digits.length >= 10 && digits.length <= 15;
    const telegram = /^@[a-zA-Z0-9_]{3,32}$/.test(contact);
    if (!phone && !telegram) { setError("Укажите номер телефона с кодом страны или Telegram в формате @username."); contactInput.current?.focus(); return; }
    setError("");
    form.reset();
    onComplete();
  }
  return (
    <form className="contact-form" onSubmit={submit}>
      {property && <p className="contact-form-property"><span>Вопрос по квартире</span><strong>{property.title}</strong><span>ЖК «{property.complex}»</span></p>}
      <div className="contact-field"><label htmlFor={`${id}-contact`}>Телефон или Telegram</label><input ref={contactInput} id={`${id}-contact`} name="contact" type="text" autoComplete="tel" spellCheck={false} required maxLength={64} placeholder="+7 … или @username" aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} onChange={() => { if (error) setError(""); }} />{error && <p id={`${id}-error`} className="contact-error" role="alert">{error}</p>}</div>
      <div className="contact-field"><label htmlFor={`${id}-question`}>Ваш вопрос <span>(необязательно)</span></label><textarea id={`${id}-question`} name="question" rows={3} maxLength={1000} placeholder="Например: ищу двухкомнатную до 10 млн ₽" /></div>
      <button className="button" type="submit" aria-describedby={`${id}-demo`} disabled={!ready}><Send aria-hidden="true" />Отправить</button>
      <noscript><p className="contact-demo-note">Для демонстрации формы включите JavaScript.</p></noscript>
      <p id={`${id}-demo`} className="contact-demo-note">Демо-версия: заявки пока не отправляются.</p>
    </form>
  );
}
