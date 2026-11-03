"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { ContactButton } from "./contact-link";
import { HomeLink } from "./home-link";

export function SiteHeader() {
  const pathname = usePathname();
  const sentinel = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  function scrollToSection(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const section = document.getElementById(event.currentTarget.hash.slice(1));
    if (!section) return;
    event.preventDefault();
    if (window.location.hash !== event.currentTarget.hash) {
      window.history.pushState(null, "", event.currentTarget.href);
    }
    section.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }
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
        {pathname === "/" ? <a href="#about" onClick={scrollToSection}>Обо мне</a> : <Link href="/#about">Обо мне</Link>}
        {pathname === "/" ? <a href="#questions" onClick={scrollToSection}>Вопросы</a> : <Link href="/#questions">Вопросы</Link>}
        <ContactButton className="nav-contact">Связаться <MessageCircle aria-hidden="true" /></ContactButton>
      </nav>
    </header></>
  );
}
