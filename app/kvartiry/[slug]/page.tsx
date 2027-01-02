import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircle, MessageSquareText } from "lucide-react";
import { getProperty, properties, formatPrice, formatArea } from "../../lib/properties";
import { PageCanvas } from "../../components/page-canvas";
import { PlanViewer } from "../../components/plan-viewer";
import { ApartmentLight } from "../../components/apartment-light";
import { ContactButton } from "../../components/contact-link";

export const dynamicParams = false;
export const generateStaticParams = () => properties.map(item => ({ slug: item.slug }));
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const property = getProperty((await params).slug);
  return { title: property ? `${property.title} — Имя Риелтора` : "Квартира не найдена" };
}

export default async function PropertyPage({ params }: Props) {
  const property = getProperty((await params).slug);
  if (!property) notFound();
  return (
    <PageCanvas>
      <main id="main" className="page-shell apartment-page">
        <Link className="back-link" href="/kvartiry"><ArrowLeft aria-hidden="true" />Все квартиры</Link>
        <header className="detail-heading">
          <div><p className="eyebrow">Демонстрационный объект</p><h1>{property.title}</h1><p className="detail-location">{property.area !== null && <>{formatArea(property.area)} · </>}{property.district} · Уфа</p><Link className="underlined-link complex-link" href={`/kompleksy/${property.complexSlug}`}>ЖК «{property.complex}»</Link></div>
          <div className="detail-price"><p>{formatPrice(property.price)}</p><ContactButton className="button" id="property-primary-contact" propertySlug={property.slug}><MessageCircle aria-hidden="true" />Спросить о квартире</ContactButton></div>
        </header>
        <div className="detail-grid">
          <div className="detail-plan" id="plan"><div className="plan-heading"><h2>Планировка</h2><span className="eyebrow">{property.id === "demo-two-room" ? "Изменённая условная планировка" : "Исходный чертёж"}</span></div><PlanViewer image={property.plan} width={property.planWidth} height={property.planHeight} title={property.title} large /><ApartmentLight key={property.planHash} property={property} /></div>
          <aside className="detail-facts">
            <h2>О квартире</h2>
            <dl><div><dt>Комнаты</dt><dd>{property.rooms === 0 ? "Студия" : property.rooms}</dd></div><div><dt>Площадь</dt><dd>{property.area === null ? "Уточняется" : formatArea(property.area)}</dd></div><div><dt>Этаж</dt><dd>{property.floor}</dd></div><div><dt>Сдача</dt><dd>{property.completion}</dd></div><div><dt>Отделка</dt><dd>{property.finish}</dd></div></dl>
            <div className="detail-note"><MessageSquareText aria-hidden="true" /><div><h3>На что посмотрим вместе</h3><p>{property.comment}</p></div></div>
            <p className="detail-demo">Цена и параметры условные. Для реальной покупки нужны проверенные сведения об объекте.</p>
          </aside>
        </div>
      </main>
    </PageCanvas>
  );
}
