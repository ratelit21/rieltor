import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, MessageSquareText } from "lucide-react";
import { getProperty, properties, discussionPath, formatPrice, formatArea } from "../../lib/properties";
import { PageCanvas } from "../../components/page-canvas";
import { PlanViewer } from "../../components/plan-viewer";
import { ApartmentLight } from "../../components/apartment-light";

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
  const discussionHref = discussionPath(property);
  return <PageCanvas><main className="page-shell apartment-page"><Link className="back-link" href="/kvartiry"><ArrowLeft />К каталогу квартир</Link><div className="detail-heading"><div><p className="demo-label">Демонстрационный объект · не предложение о продаже</p><h1>{property.title}</h1><Link className="underlined-link" href={`/kompleksy/${property.complexSlug}`}>ЖК «{property.complex}»</Link><p className="muted">{property.district} · Уфа</p></div><div className="detail-price"><span>Условная цена</span><p>{formatPrice(property.price)}</p><Link className="button" href={discussionHref}>Обсудить квартиру <ArrowRight /></Link></div></div><div className="detail-grid"><div className="detail-plan" id="plan"><PlanViewer image={property.plan} width={property.planWidth} height={property.planHeight} title={property.title} large /><p className="plan-disclaimer">Демонстрационный план. Параметры модели служат для проверки интерфейса, это не реальная квартира.</p><ApartmentLight key={property.planHash} property={property} /></div><aside className="detail-facts"><h2>Что известно в примере</h2><dl><div><dt>Комнаты</dt><dd>{property.rooms === 0 ? "Студия" : property.rooms}</dd></div><div><dt>Площадь</dt><dd>{property.area === null ? "Не подтверждена" : formatArea(property.area)}</dd></div><div><dt>Сдача</dt><dd>{property.completion}</dd></div><div><dt>Этаж</dt><dd>{property.floor}</dd></div><div><dt>Отделка</dt><dd>{property.finish}</dd></div><div><dt>Ориентация окон</dt><dd>{property.lightModel ? "Задана в демо-модели" : "Уточняется"}</dd></div></dl><p className="muted">Параметры заданы для демонстрации интерфейса. Актуальные сведения появятся вместе с реальными объектами.</p></aside></div><section className="detail-comment"><MessageSquareText /><div><p className="eyebrow">Что обсудим с риелтором</p><h2>Посмотрим на план<br />через ваши привычки</h2><p>{property.comment}</p></div><ul className="check-list"><li><Check />Как отделить общую и личную зоны</li><li><Check />Где разместить вещи и рабочее место</li><li><Check />Насколько удобны проходы и двери</li></ul></section><section className="inline-invitation"><h2>Есть вопросы по этому плану?</h2><p>Перейдём к запросу с сохранением выбранной квартиры. Контекст останется с вами.</p><Link className="button" href={discussionHref}>Обсудить этот вариант <ArrowRight /></Link></section></main></PageCanvas>;
}
