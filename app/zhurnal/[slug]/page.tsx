import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { PageCanvas } from "../../components/page-canvas";
import { articles } from "../../lib/articles";

export const dynamicParams = false;
export const generateStaticParams = () => articles.map(item => ({ slug: item.slug }));

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: `${articles.find(item => item.slug === slug)?.title ?? "Материал не найден"} — Имя Риелтора` };
}
export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = articles.find(item => item.slug === slug);
  if (!article) notFound();
  return <PageCanvas><main className="page-shell article-page"><Link href="/zhurnal" className="back-link"><ArrowLeft />Все записки</Link><article><header className="article-heading"><p className="eyebrow">{article.category}</p><h1>{article.title}</h1><p className="article-intro">{article.intro}</p></header><div className="article-body">{article.sections.map((section, index) => <section key={section.title}><span className="article-section-number">0{index + 1}</span><h2>{section.title}</h2><p>{section.text}</p></section>)}</div></article><section className="inline-invitation"><h2>Применим к вашей задаче?</h2><p>Соберём ваши ориентиры и вопросы к будущей квартире.</p><Link href="/podbor" className="button">Составить запрос <ArrowRight /></Link></section></main></PageCanvas>;
}
