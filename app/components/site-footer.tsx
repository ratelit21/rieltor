import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function SiteFooter() {
  return <footer className="site-footer"><div className="footer-main"><Link href="/" className="footer-brand">Имя Риелтора<span>Новостройки · Уфа</span></Link><nav aria-label="Навигация в подвале"><Link href="/kvartiry">Квартиры</Link><Link href="/#approach">О подходе</Link><Link href="/zhurnal">Записки о выборе</Link></nav><Link href="/podbor" className="footer-contact">Начнём с вашей задачи <ArrowUpRight /></Link></div><div className="footer-bottom"><span>Демонстрационная версия. Имя и объект — примеры.</span><span>Контакты уточняются. Заявки пока не принимаются.</span></div></footer>;
}
