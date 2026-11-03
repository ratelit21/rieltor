"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { ContactButton } from "./contact-link";
import { HomeLink } from "./home-link";

export function SiteHeader() {
  const pathname = usePathname();
  const sentinel = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const target = sentinel.current;
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setScrolled(true);
      else if (entry.intersectionRatio === 1) setScrolled(false);
    }, { threshold: [0, 1] });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  return (
    <><div ref={sentinel} className="header-sentinel" aria-hidden="true" /><header className="site-header" data-scrolled={scrolled}>
      <HomeLink className="brand" label="Имя Риелтора — главная"><span className="brand-name">Имя Риелтора</span><span className="brand-caption">Личный риелтор · Уфа</span></HomeLink>
      <nav className="site-nav" aria-label="Основная навигация">
        <Link href="/kvartiry" aria-current={pathname.startsWith("/kvartiry") ? "page" : undefined}>Квартиры</Link>
        {pathname === "/" ? <a href="#about">Обо мне</a> : <Link href="/#about">Обо мне</Link>}
        {pathname === "/" ? <a href="#questions">Вопросы</a> : <Link href="/#questions">Вопросы</Link>}
        <ContactButton className="nav-contact">Связаться <MessageCircle aria-hidden="true" /></ContactButton>
      </nav>
    </header></>
  );
}
