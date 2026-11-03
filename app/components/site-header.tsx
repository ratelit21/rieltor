"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { ContactButton } from "./contact-link";

export function SiteHeader() {
  const pathname = usePathname();
  const sentinel = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const target = sentinel.current;
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting));
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  return (
    <><div ref={sentinel} className="header-sentinel" aria-hidden="true" /><header className="site-header" data-scrolled={scrolled}>
      <Link href="/" className="brand" aria-label="Имя Риелтора — главная"><span className="brand-name">Имя Риелтора<span className="brand-line" aria-hidden="true" /></span><span className="brand-caption">Личный риелтор · Уфа</span></Link>
      <nav className="site-nav" aria-label="Основная навигация">
        <Link href="/kvartiry" aria-current={pathname.startsWith("/kvartiry") ? "page" : undefined}>Квартиры</Link>
        <Link href={pathname === "/" ? "#about" : "/#about"}>Обо мне</Link>
        <Link href={pathname === "/" ? "#questions" : "/#questions"}>Вопросы</Link>
        <ContactButton className="nav-contact">Связаться <MessageCircle aria-hidden="true" /></ContactButton>
      </nav>
    </header></>
  );
}
