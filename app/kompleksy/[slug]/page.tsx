import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin } from "lucide-react";
import { PageCanvas } from "../../components/page-canvas";
import { PropertyCard } from "../../components/property-card";
import { properties } from "../../lib/properties";

export const dynamicParams = false;
export const generateStaticParams = () => [...new Set(properties.map(item => item.complexSlug))].map(slug => ({ slug }));
export const metadata: Metadata = { title: "Жилой комплекс — Имя Риелтора" };

export default async function ComplexPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const matches = properties.filter(item => item.complexSlug === slug);
  const property = matches[0];
  if (!property) notFound();
  return (
    <PageCanvas><main id="main" className="page-shell complex-page">
      <Link href="/kvartiry" className="back-link"><ArrowLeft aria-hidden="true" />Все квартиры</Link>
      <header className="page-heading complex-heading"><p className="eyebrow">Демонстрационный комплекс</p><h1>ЖК «{property.complex}»</h1><p><MapPin aria-hidden="true" />{property.district} · Уфа</p></header>
      <div className="complex-layout">
        <aside className="complex-overview"><p className="eyebrow">О комплексе</p><h2>Начнём с того,<br />что важно вам.</h2><p>Посмотрите доступные планировки. Расположение, условия покупки и детали дома разберём вместе.</p><dl><div><dt>Район</dt><dd>{property.district}</dd></div><div><dt>Квартир в примере</dt><dd>{matches.length}</dd></div></dl><p className="notice complex-notice">Демонстрационный комплекс. Адрес, застройщик и инфраструктура пока не указаны.</p></aside>
        <section aria-labelledby="complex-plans-title"><div className="section-heading"><h2 id="complex-plans-title">Квартиры в комплексе</h2></div><div className="complex-offers">{matches.map(item => <PropertyCard key={item.id} property={item} eager />)}</div></section>
      </div>
    </main></PageCanvas>
  );
}
