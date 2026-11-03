import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageCanvas } from "./components/page-canvas";

export default function NotFound() {
  return <PageCanvas><main id="main" className="page-shell not-found"><p className="eyebrow">404 · Страница не найдена</p><h1>Посмотрим другие варианты?</h1><p>Возможно, ссылка устарела. Другие квартиры доступны в каталоге.</p><Link href="/kvartiry" className="button button-light">Смотреть квартиры <ArrowRight aria-hidden="true" /></Link></main></PageCanvas>;
}
