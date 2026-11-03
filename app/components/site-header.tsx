"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { ContactButton } from "./contact-link";
import { HomeLink } from "./home-link";
import { SiteScenery } from "./site-scenery";

let sectionNavigationTimeout: number | undefined;
function finishSectionNavigation() {
  delete document.documentElement.dataset.sectionNavigation;
  window.clearTimeout(sectionNavigationTimeout);
  sectionNavigationTimeout = undefined;
}
function prepareSectionNavigation() {
  if (!matchMedia("(max-width: 700px)").matches) return;
  document.documentElement.dataset.sectionNavigation = "pending";
  window.clearTimeout(sectionNavigationTimeout);
  sectionNavigationTimeout = window.setTimeout(() => {
    if (document.documentElement.hasAttribute("data-section-navigation")) {
      document.documentElement.dataset.sectionNavigation = "waiting";
    }
  }, 4000);
}

export function SiteHeader() {
  const pathname = usePathname();
  const sentinel = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [headerReady, setHeaderReady] = useState(false);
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
  useLayoutEffect(() => {
    if (pathname === "/" && ["#about", "#questions"].includes(window.location.hash)) {
      const section = document.getElementById(window.location.hash.slice(1));
      const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
      if (section && Math.abs(section.getBoundingClientRect().top - offset) > 1) {
        section.scrollIntoView({ block: "start", behavior: "instant" });
      }
    }
    setScrolled(window.scrollY > (sentinel.current?.offsetHeight ?? 96));
    setHeaderReady(false);
    // Paint the destination's header before enabling its normal scroll fade.
    let remainingFrames = document.documentElement.hasAttribute("data-section-navigation") ? 3 : 2;
    let frame = requestAnimationFrame(function settle() {
      if (--remainingFrames) { frame = requestAnimationFrame(settle); return; }
      setHeaderReady(true);
      if (pathname === "/" && document.querySelector("[data-home-entrance]")) finishSectionNavigation();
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
        <Link href="/kvartiry" onNavigate={finishSectionNavigation} aria-current={pathname.startsWith("/kvartiry") ? "page" : undefined}>Квартиры</Link>
        {pathname === "/" ? <a href="#about" onClick={scrollToSection}>Обо мне</a> : <Link href="/#about" scroll={false} onNavigate={prepareSectionNavigation}>Обо мне</Link>}
        {pathname === "/" ? <a href="#questions" onClick={scrollToSection}>Вопросы</a> : <Link href="/#questions" scroll={false} onNavigate={prepareSectionNavigation}>Вопросы</Link>}
        <ContactButton className="nav-contact">Связаться <MessageCircle aria-hidden="true" /></ContactButton>
      </nav>
    </header></>
  );
}
