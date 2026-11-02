"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";

export function SiteHeader() {
  const pathname = usePathname();
  const links = [["/kvartiry", "Квартиры"], ["/#approach", "О подходе"], ["/zhurnal", "Записки"], ["/podbor", "Связаться"]];
  return <header className="site-header">
    <Link href="/" className="brand" aria-label="Имя Риелтора — главная"><span className="brand-name">Имя Риелтора<span className="brand-line" aria-hidden="true" /></span><span className="brand-caption">Личный риелтор · Уфа</span></Link>
    <nav className="site-nav" aria-label="Основная навигация">{links.map(([href, label]) => <Link key={href} href={href} className={href === "/podbor" ? "nav-contact" : undefined} aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined}>{label}{href === "/podbor" && <ArrowRight />}</Link>)}</nav>
  </header>;
}
