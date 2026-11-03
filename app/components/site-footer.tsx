import Link from "next/link";

export function SiteFooter({ variant = "standard" }: { variant?: "standard" | "minimal" }) {
  if (variant === "minimal") return <footer className="site-footer footer-minimal"><Link href="/">Имя Риелтора · Уфа</Link><span>Демо-версия</span></footer>;
  return (
    <footer className="site-footer">
      <Link href="/" className="footer-brand">Имя Риелтора <span>· Уфа</span></Link>
      <nav aria-label="Навигация в подвале"><Link href="/kvartiry">Квартиры</Link></nav>
      <p>Демо-версия · Объекты и цены — примеры</p>
    </footer>
  );
}
