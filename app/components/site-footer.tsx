import { SectionLink } from "./section-link";
import { HomeLink } from "./home-link";
import { withBasePath } from "../lib/paths";

const credits = <a className="footer-credits" href={withBasePath("/full-demo/CREDITS.txt")}>Источники</a>;

export function SiteFooter({ variant = "standard" }: { variant?: "standard" | "minimal" }) {
  if (variant === "minimal") return <footer className="site-footer footer-minimal"><HomeLink>Имя Риелтора · Уфа</HomeLink><span>Демо-версия</span>{credits}</footer>;
  return (
    <footer className="site-footer">
      <HomeLink className="footer-brand">Имя Риелтора <span>· Уфа</span></HomeLink>
      <nav aria-label="Навигация в подвале"><SectionLink href="/kvartiry">Квартиры</SectionLink>{credits}</nav>
      <p>Демо-версия · Объекты и цены — примеры</p>
    </footer>
  );
}
