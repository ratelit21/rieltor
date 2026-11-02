import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageCanvas } from "../components/page-canvas";
import { articles } from "../lib/articles";

export const metadata: Metadata = { title: "Записки о выборе — Имя Риелтора" };
export default function JournalPage() {
  return <PageCanvas><main className="page-shell journal-page"><header className="page-heading"><h1>Чуть больше ясности.<br />Чуть ближе к дому.</h1><p>Короткие материалы о пространстве, окружении и ваших приоритетах. Общие ориентиры для первого разговора.</p></header><div className="journal-list">{articles.map((article, index) => <Link className="journal-entry" key={article.slug} href={`/zhurnal/${article.slug}`}><span className="journal-index">0{index + 1}</span><div><span className="eyebrow">{article.category}</span><h2>{article.title}</h2><p>{article.intro}</p></div><span className="journal-open"><span>Читать записку</span><ArrowUpRight /></span></Link>)}</div></main></PageCanvas>;
}
