import Link from "next/link";
import { ArrowRight, Building2, CalendarDays, Sun } from "lucide-react";
import { property as featured, formatPrice, formatArea, propertyPath } from "../lib/properties";
import type { Property } from "../lib/property-types";
import { matchingLightModel } from "../lib/plan-light";
import { PlanViewer } from "./plan-viewer";
import { ContactButton } from "./contact-link";

export function PropertyCard({ property = featured, headingLevel = 3, eager = false }: { property?: Property; headingLevel?: 2 | 3; eager?: boolean }) {
  const Title = headingLevel === 2 ? "h2" : "h3";
  const rooms = property.rooms === 0 ? "Студия" : `${property.rooms} ${property.rooms === 1 ? "комната" : "комнаты"}`;
  return (
    <article className="property-card" data-property-slug={property.slug}>
      <div className="card-heading"><p className="eyebrow">Демонстрационный вариант</p><p className="property-price">{formatPrice(property.price)}</p><Title><Link href={propertyPath(property)}>{rooms}{property.area !== null && <> · {formatArea(property.area)}</>}</Link></Title><p className="property-location">{property.district} · Уфа</p></div>
      <div className="property-card-plan"><PlanViewer image={property.plan} width={property.planWidth} height={property.planHeight} title={property.title} eager={eager} /></div>
      <ul className="property-facts"><li><Building2 aria-hidden="true" />{property.floor} этаж</li><li><CalendarDays aria-hidden="true" />{property.completion}</li></ul>
      <div className="card-actions"><ContactButton className="button button-light" propertySlug={property.slug}>Спросить о квартире <ArrowRight aria-hidden="true" /></ContactButton><div className="card-secondary-actions"><Link className="underlined-link" href={propertyPath(property)}>Подробнее <ArrowRight aria-hidden="true" /></Link>{matchingLightModel(property) && <Link className="underlined-link property-light-link" href={`${propertyPath(property)}#light`} aria-label={`Свет на плане: ${property.title}`}><Sun aria-hidden="true" />Свет на плане</Link>}</div></div>
    </article>
  );
}
