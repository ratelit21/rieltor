import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, MapPin } from "lucide-react";
import { PageCanvas } from "../../components/page-canvas";
import { PropertyCard } from "../../components/property-card";
import { properties, discussionPath } from "../../lib/properties";

export const dynamicParams = false;
export const generateStaticParams = () => [...new Set(properties.map(item => item.complexSlug))].map(slug => ({ slug }));

export const metadata: Metadata = { title: "Жилой комплекс — демонстрационный пример" };
export default async function ComplexPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const matches = properties.filter(item => item.complexSlug === slug);
  const property = matches[0];
  if (!property) notFound();
  const discussionHref = discussionPath(property);
  return <PageCanvas><main className="page-shell complex-page"><Link href="/kvartiry" className="back-link"><ArrowLeft />К каталогу</Link><header className="page-heading complex-heading"><p className="demo-label">Демонстрационная страница комплекса</p><h1>ЖК «{property.complex}»</h1><p><MapPin />{property.district} · Уфа</p></header><div className="complex-overview"><h2>Прежде чем выбирать дом,<br />познакомимся с окружением</h2><div><p>Это пример информационной страницы. Здесь появятся проверенные сведения о комплексе, его расположении, инфраструктуре и вариантах квартир.</p><dl className="summary-list"><div><dt>Адрес и застройщик</dt><dd>Уточняются</dd></div><div><dt>Сроки и корпуса</dt><dd>Нужны исходные данные</dd></div><div><dt>Двор и инфраструктура</dt><dd>Сведения не добавлены</dd></div></dl><p className="muted">Фотографии, карта и расстояния не показаны: подтверждённых материалов пока нет.</p></div></div><section><div className="section-heading"><p className="eyebrow">Планировки для обсуждения</p><h2>Начнём с квартиры</h2></div><div className="catalogue-list">{matches.map(item => <PropertyCard key={item.id} property={item} eager />)}</div></section><section className="inline-invitation"><h2>Обсудим окружение и сам дом</h2><p>Все вопросы адресованы вашему риелтору. Это не переход в отдел продаж комплекса.</p><Link href={discussionHref} className="button">Обсудить с риелтором <ArrowRight /></Link></section></main></PageCanvas>;
}
