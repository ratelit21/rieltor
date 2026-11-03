"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ContactForm, type ContactProperty } from "../components/contact-form";
import { useContact } from "../components/contact-provider";
import { ContactCall } from "../components/contact-call";

export function Brief({ selectedProperty, unknownProperty }: { selectedProperty: ContactProperty | null; unknownProperty: boolean }) {
  const { completeContact } = useContact();
  return (
    <div className="contact-page-content">
      <header className="contact-heading"><p className="eyebrow">Личный риелтор · Уфа</p><h1>Связаться с риелтором</h1></header>
      <ContactCall />
      <p className="contact-form-divider">Или оставьте контакт — я свяжусь с вами.</p>
      {unknownProperty && <p className="notice">Квартира по этой ссылке не найдена. Можно задать общий вопрос или <Link href="/kvartiry">выбрать другую</Link>.</p>}
      <ContactForm property={selectedProperty} onComplete={completeContact} />
      <Link className="back-link contact-back" href="/kvartiry"><ArrowLeft aria-hidden="true" />Посмотреть квартиры</Link>
    </div>
  );
}
