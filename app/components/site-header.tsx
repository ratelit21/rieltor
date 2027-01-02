"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { House, MessageCircle } from "lucide-react";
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
  const [currentSection, setCurrentSection] = useState("");
  function navigateToSection(event: { preventDefault: () => void }, href: string) {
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
  useEffect(() => {
    if (pathname !== "/") return;
    const sections = document.querySelectorAll("#about, #questions");
    let observer: IntersectionObserver;
    function observeSections() {
      observer?.disconnect();
      const top = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + 16;
      const bottom = Math.max(0, window.innerHeight - top - 1);
      // Follow the section just below the sticky header, including manual scroll and Back.
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          const id = entry.target.id;
          setCurrentSection(current => entry.isIntersecting ? id : current === id ? "" : current);
        }
      }, { rootMargin: `-${top}px 0px -${bottom}px 0px` });
      sections.forEach(section => observer.observe(section));
    }
    observeSections();
    window.addEventListener("resize", observeSections);
    return () => { observer.disconnect(); window.removeEventListener("resize", observeSections); };
  }, [pathname]);
  return (
    <><div ref={sentinel} className="header-sentinel" aria-hidden="true" /><header className="site-header" data-scrolled={scrolled} data-ready={headerReady}>
      <div className="header-background" aria-hidden="true"><SiteScenery /></div>
      <HomeLink className="brand" label="Имя Риелтора — главная"><House aria-hidden="true" /><span className="brand-text"><span className="brand-name">Имя Риелтора</span><span className="brand-caption">Личный риелтор · Уфа</span></span></HomeLink>
      <nav className="site-nav" aria-label="Основная навигация">
        <Link href="/kvartiry" onNavigate={event => navigateToSection(event, "/kvartiry")} aria-current={pathname.startsWith("/kvartiry") ? "page" : undefined}>Квартиры</Link>
        {pathname === "/" ? <a href="#about" aria-current={currentSection === "about" ? "location" : undefined} onClick={scrollToSection}>Обо мне</a> : <Link href="/#about" scroll={false} onNavigate={event => navigateToSection(event, "/#about")}>Обо мне</Link>}
        {pathname === "/" ? <a href="#questions" aria-current={currentSection === "questions" ? "location" : undefined} onClick={scrollToSection}>Вопросы</a> : <Link href="/#questions" scroll={false} onNavigate={event => navigateToSection(event, "/#questions")}>Вопросы</Link>}
        <ContactButton className="nav-contact"><MessageCircle aria-hidden="true" />Связаться</ContactButton>
      </nav>
    </header></>
  );
}
