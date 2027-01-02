import Link from "next/link";
import { Building2, CalendarDays, MessageCircle, Sun } from "lucide-react";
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
      <div className="property-card-plan"><PlanViewer image={property.plan} width={property.planWidth} height={property.planHeight} title={property.title} eager={eager} /></div>
      <div className="card-heading"><Title><Link href={propertyPath(property)}>{rooms}{property.area !== null && <><span className="property-sep"> · </span><span className="property-area">{formatArea(property.area)}</span></>}</Link></Title><p className="property-location">{property.district}<span className="property-city"> · Уфа</span></p><p className="property-price">{formatPrice(property.price)}</p><p className="eyebrow">Демонстрационный вариант</p></div>
      <ul className="property-facts"><li><Building2 aria-hidden="true" />{property.floor} этаж</li><li><CalendarDays aria-hidden="true" />{property.completion}</li></ul>
      <div className="card-actions">
        <Link className="property-more" href={propertyPath(property)} aria-label={`Подробнее: ${property.title}`}>Подробнее</Link>
        <div className="card-secondary-actions">
          <ContactButton className="property-ask" label={`Спросить о квартире: ${property.title}`} propertySlug={property.slug}><MessageCircle aria-hidden="true" />Спросить о квартире</ContactButton>
          {matchingLightModel(property) && <Link className="underlined-link property-light-link" href={`${propertyPath(property)}#light`} aria-label={`Свет на плане: ${property.title}`}><Sun aria-hidden="true" />Свет на плане</Link>}
        </div>
      </div>
    </article>
  );
}
