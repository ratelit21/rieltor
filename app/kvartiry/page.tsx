import type { Metadata } from "next";
import { Suspense } from "react";
import { PageCanvas } from "../components/page-canvas";
import { PropertyCard } from "../components/property-card";
import { properties, districts } from "../lib/properties";
import { CatalogueContents, CatalogueFilters } from "./catalogue-filters";

export const metadata: Metadata = { title: "Квартиры — Имя Риелтора · Уфа" };
export default function CataloguePage() {
  const entries = properties.map((item, index) => ({ id: item.id, rooms: item.rooms, price: item.price, districtSlug: item.districtSlug, card: <PropertyCard property={item} headingLevel={2} eager={index < 2} /> }));
  return <PageCanvas><main id="main" className="page-shell catalogue-page"><header className="page-heading"><p className="eyebrow">Новостройки Уфы</p><h1>Квартиры для сравнения</h1><p>Посмотрите планировки и цены. Понравится вариант — обсудим его вместе.</p></header><noscript><p className="notice">Без JavaScript показаны все квартиры.</p></noscript><Suspense fallback={<CatalogueContents entries={entries} districts={districts} />}><CatalogueFilters entries={entries} districts={districts} /></Suspense></main></PageCanvas>;
}
