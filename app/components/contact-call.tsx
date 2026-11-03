"use client";

import { useId, useState } from "react";
import { Phone, Send } from "lucide-react";
import { contactDetails } from "../lib/contact-details";

export function ContactCall() {
  const id = useId();
  const [notice, setNotice] = useState("");
  const phone = contactDetails.phone.trim();
  const telegram = contactDetails.telegram.trim().replace(/^@/, "");
  const channels = [
    { name: "Позвонить", Icon: Phone, href: phone ? `tel:${phone.replace(/[^+\d]/g, "")}` : "", detail: phone || "+7 (___) ___-__-__", className: "contact-channel contact-phone", unavailable: "Демонстрация: номер телефона ещё не подключён. Можно посмотреть форму ниже." },
    { name: "Написать в Telegram", Icon: Send, href: telegram ? `https://t.me/${encodeURIComponent(telegram)}` : "", detail: "", className: "contact-channel contact-telegram", unavailable: "Демонстрация: Telegram риелтора ещё не подключён. Можно посмотреть форму ниже." },
  ];
  return <div className="contact-channels">{channels.map(({ name, Icon, href, detail, className, unavailable }) => {
    const content = <><Icon aria-hidden="true" /><span><strong>{name}</strong>{detail && <span>{detail}</span>}</span>{!href && <small>Демо</small>}</>;
    return href ? <a key={name} href={href} className={className} target={name === "Написать в Telegram" ? "_blank" : undefined} rel={name === "Написать в Telegram" ? "noopener noreferrer" : undefined}>{content}</a> : <button key={name} type="button" className={className} aria-describedby={notice ? id : undefined} onClick={() => setNotice(unavailable)}>{content}</button>;
  })}{notice && <p id={id} className="contact-channel-notice" role="status">{notice}</p>}</div>;
}
