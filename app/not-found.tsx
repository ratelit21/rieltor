import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageCanvas } from "./components/page-canvas";

export default function NotFound() {
  return <PageCanvas><main className="page-shell not-found"><p className="eyebrow">404 · Страница не найдена</p><h1>Вернёмся туда,<br />где можно выбрать</h1><p>Возможно, ссылка устарела или объект ещё не добавлен. Каталог и запрос на подбор остаются доступны.</p><div className="button-row"><Link href="/kvartiry" className="button">К каталогу <ArrowRight /></Link><Link href="/" className="underlined-link">На главную</Link></div></main></PageCanvas>;
}
