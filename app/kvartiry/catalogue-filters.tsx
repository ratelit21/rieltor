"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, SlidersHorizontal } from "lucide-react";
import { withBasePath } from "../lib/paths";

type Entry = { id: string; rooms: number; price: number; districtSlug: string; card: ReactNode };
type Props = { entries: Entry[]; districts: [string, string][] };
type Query = { rooms?: string; budget?: string; district?: string };

export function CatalogueContents({ entries, districts, query = {} }: Props & { query?: Query }) {
  const { rooms = "", budget = "", district = "" } = query;
  const matches = entries.filter(item => (!rooms || String(item.rooms) === rooms)
    && (!budget || Number.isFinite(Number(budget)) && item.price <= Number(budget))
    && (!district || item.districtSlug === district));
  return <><form key={`${rooms}-${budget}-${district}`} action={withBasePath("/kvartiry/")} method="get" className="catalogue-filters"><span className="filter-caption"><SlidersHorizontal />Параметры</span><label>Комнаты<select aria-label="Комнаты" name="rooms" defaultValue={rooms}><option value="">Любые</option><option value="0">Студия</option><option value="1">1 комната</option><option value="2">2 комнаты</option><option value="3">3 комнаты</option></select></label><label>Бюджет<select aria-label="Бюджет" name="budget" defaultValue={budget}><option value="">Любой</option><option value="8000000">До 8 млн ₽</option><option value="10000000">До 10 млн ₽</option><option value="15000000">До 15 млн ₽</option></select></label><label>Район<select aria-label="Район" name="district" defaultValue={district}><option value="">Все районы</option>{districts.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><button className="button" type="submit">Показать <ArrowRight /></button><Link href="/kvartiry" className="underlined-link">Сбросить</Link></form><p className="results-caption" aria-live="polite">{matches.length ? `Найдено примеров: ${matches.length}` : "Нет подходящих примеров"}. Реальные предложения появятся после наполнения каталога.</p>{matches.length ? <div className="catalogue-list">{matches.map(item => <div key={item.id}>{item.card}</div>)}</div> : <section className="empty-state"><h2>Пока нет подходящих вариантов</h2><p>В демонстрационном каталоге нет совпадений по выбранным параметрам. Измените параметры или составьте запрос на подбор.</p><div className="button-row"><Link href="/kvartiry" className="button button-light">Сбросить параметры</Link><Link href="/podbor" className="underlined-link">Составить запрос <ArrowRight /></Link></div></section>}</>;
}

export function CatalogueFilters(props: Props) {
  const params = useSearchParams();
  return <CatalogueContents {...props} query={{ rooms: params.get("rooms") ?? "", budget: params.get("budget") ?? "", district: params.get("district") ?? "" }} />;
}
