import Link from "next/link";
import { ArrowRight, Building2, CalendarDays, KeyRound, MessageSquareText, Sun } from "lucide-react";
import { property as featured, formatPrice, formatArea, discussionPath, propertyPath } from "../lib/properties";
import type { Property } from "../lib/property-types";
import { PlanViewer } from "./plan-viewer";

export function PropertyCard({ property = featured, headingLevel = 3, eager = false }: { property?: Property; headingLevel?: 2 | 3; eager?: boolean }) {
  const propertyHref = propertyPath(property);
  const discussionHref = discussionPath(property);
  const Title = headingLevel === 2 ? "h2" : "h3";
  return <article className="property-card" data-property-slug={property.slug}><div className="property-card-copy"><p className="demo-label">Демонстрационный объект</p><p className="property-price">{formatPrice(property.price)}</p><Title><Link href={propertyHref}>{property.title}</Link></Title><p className="property-area">{property.area === null ? "Площадь уточняется по исходному плану" : formatArea(property.area)}</p><p className="property-complex">ЖК «{property.complex}»</p><p className="muted">{property.district} · Уфа</p><ul className="property-facts"><li><CalendarDays />{property.completion}</li><li><Building2 />{property.floor} этаж</li><li><KeyRound />{property.finish}</li></ul><p className="realtor-note"><MessageSquareText /><span>{property.comment}</span></p><div className="button-row"><Link className="button" href={discussionHref}>Обсудить квартиру <ArrowRight /></Link><Link className="underlined-link" href={propertyHref}>Открыть квартиру <ArrowRight /></Link></div></div><div className="property-card-plan"><PlanViewer image={property.plan} width={property.planWidth} height={property.planHeight} title={property.title} eager={eager} /><Link className="card-light-link" href={`${propertyHref}#light`}><Sun /><span>Как здесь будет падать свет<span>Разобрать ориентацию окон</span></span><ArrowRight /></Link></div><p className="card-disclaimer">Условная цена и параметры. Это не предложение о продаже.</p></article>;
}
