"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { ContactButton } from "./contact-link";
import { HomeLink } from "./home-link";
import { SiteScenery } from "./site-scenery";
import { cancelSectionNavigation, completeSectionNavigation, startSectionNavigation } from "../lib/section-navigation";

export function SiteHeader() {
  const pathname = usePathname().replace(/\/$/, "") || "/";
  const router = useRouter();
  const sentinel = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [headerReady, setHeaderReady] = useState(false);
  function navigateToSection(event: { preventDefault: () => void }, href: string) {
    if (!matchMedia("(max-width: 700px)").matches) return;
    if (href === "/kvartiry" && pathname === "/kvartiry") { cancelSectionNavigation(); return; }
    event.preventDefault();
    startSectionNavigation(href, () => router.push(href, { scroll: false }));
  }
  function scrollToSection(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const section = document.getElementById(event.currentTarget.hash.slice(1));
    if (!section) return;
    cancelSectionNavigation();
    event.preventDefault();
    if (window.location.hash !== event.currentTarget.hash) {
      window.history.pushState(null, "", event.currentTarget.href);
    }
    section.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }
  useLayoutEffect(() => {
    const canvas = sentinel.current?.parentElement ?? null;
    const transitioned = completeSectionNavigation(pathname, canvas);
    if (pathname === "/" && ["#about", "#questions"].includes(window.location.hash)) {
      const section = canvas?.querySelector<HTMLElement>(window.location.hash);
      const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
      if (section && Math.abs(section.getBoundingClientRect().top - offset) > 1) {
        section.scrollIntoView({ block: "start", behavior: "instant" });
      }
    }
    setScrolled(window.scrollY > (sentinel.current?.offsetHeight ?? 96));
    if (transitioned) { setHeaderReady(true); return; }
    setHeaderReady(false);
    let remainingFrames = 2;
    let frame = requestAnimationFrame(function settle() {
      if (--remainingFrames) { frame = requestAnimationFrame(settle); return; }
      setHeaderReady(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname]);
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
    <><div ref={sentinel} className="header-sentinel" aria-hidden="true" /><header className="site-header" data-scrolled={scrolled} data-ready={headerReady}>
      <div className="header-background" aria-hidden="true"><SiteScenery /></div>
      <HomeLink className="brand" label="Имя Риелтора — главная"><span className="brand-name">Имя Риелтора</span><span className="brand-caption">Личный риелтор · Уфа</span></HomeLink>
      <nav className="site-nav" aria-label="Основная навигация">
        <Link href="/kvartiry" onNavigate={event => navigateToSection(event, "/kvartiry")} aria-current={pathname.startsWith("/kvartiry") ? "page" : undefined}>Квартиры</Link>
        {pathname === "/" ? <a href="#about" onClick={scrollToSection}>Обо мне</a> : <Link href="/#about" scroll={false} onNavigate={event => navigateToSection(event, "/#about")}>Обо мне</Link>}
        {pathname === "/" ? <a href="#questions" onClick={scrollToSection}>Вопросы</a> : <Link href="/#questions" scroll={false} onNavigate={event => navigateToSection(event, "/#questions")}>Вопросы</Link>}
        <ContactButton className="nav-contact">Связаться <MessageCircle aria-hidden="true" /></ContactButton>
      </nav>
    </header></>
  );
}
