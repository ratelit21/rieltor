import { SectionLink } from "./section-link";
import { HomeLink } from "./home-link";

export function SiteFooter({ variant = "standard" }: { variant?: "standard" | "minimal" }) {
  if (variant === "minimal") return <footer className="site-footer footer-minimal"><HomeLink>Имя Риелтора · Уфа</HomeLink><span>Демо-версия</span></footer>;
  return (
    <footer className="site-footer">
      <HomeLink className="footer-brand">Имя Риелтора <span>· Уфа</span></HomeLink>
      <nav aria-label="Навигация в подвале"><SectionLink href="/kvartiry">Квартиры</SectionLink></nav>
      <p>Демо-версия · Объекты и цены — примеры</p>
    </footer>
  );
}
