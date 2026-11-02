import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageCanvas } from "../components/page-canvas";
import { PropertyCard } from "../components/property-card";
import { properties, districts } from "../lib/properties";
import { CatalogueContents, CatalogueFilters } from "./catalogue-filters";

export const metadata: Metadata = { title: "Квартиры — Имя Риелтора · Уфа" };
export default function CataloguePage() {
  const entries = properties.map((item, index) => ({ id: item.id, rooms: item.rooms, price: item.price, districtSlug: item.districtSlug, card: <PropertyCard property={item} headingLevel={2} eager={index === 0} /> }));
  return <PageCanvas><main className="page-shell catalogue-page"><header className="page-heading"><h1>Квартиры, которые стоит сравнить</h1><p>Начните с того, что важно вам. Планировку, район и условия покупки обсудим вместе.</p></header><noscript><p className="notice">Все квартиры доступны ниже. Для фильтрации включите JavaScript.</p></noscript><Suspense fallback={<CatalogueContents entries={entries} districts={districts} />}><CatalogueFilters entries={entries} districts={districts} /></Suspense><section className="inline-invitation"><h2>Нужен другой вариант?</h2><p>Не обязательно начинать с готового списка. Расскажите о своей задаче — соберём ориентиры для подбора.</p><Link href="/podbor" className="button button-light">Составить запрос <ArrowRight /></Link></section></main></PageCanvas>;
}
