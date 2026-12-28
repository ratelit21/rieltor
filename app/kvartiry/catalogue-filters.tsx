"use client";

import { useRef, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { withBasePath } from "../lib/paths";
import { useCatalogueEntrance } from "./use-catalogue-entrance";

type Entry = { id: string; rooms: number; price: number; districtSlug: string; card: ReactNode };
type Props = { entries: Entry[]; districts: [string, string][] };
type Query = { rooms?: string; budget?: string; district?: string };

export function FilterForm({ districts, query = {}, onSubmit }: {
  districts: Props["districts"];
  query?: Query;
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const { rooms = "", budget = "", district = "" } = query;
  return (
    <form key={`${rooms}-${budget}-${district}`} action={withBasePath("/kvartiry/")} method="get" onSubmit={onSubmit} className="catalogue-filters">
      <label>Комнаты<select aria-label="Комнаты" name="rooms" defaultValue={rooms}><option value="">Любые</option><option value="0">Студия</option><option value="1">1 комната</option><option value="2">2 комнаты</option><option value="3">3 комнаты</option></select></label>
      <label>Бюджет<select aria-label="Бюджет" name="budget" defaultValue={budget}><option value="">Любой</option><option value="8000000">До 8 млн ₽</option><option value="10000000">До 10 млн ₽</option><option value="15000000">До 15 млн ₽</option></select></label>
      <label>Район<select aria-label="Район" name="district" defaultValue={district}><option value="">Все районы</option>{districts.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <button className="button" type="submit">Показать</button>
      {(rooms || budget || district) && <Link href="/kvartiry" className="underlined-link">Сбросить</Link>}
    </form>
  );
}

export function CatalogueContents({ entries, districts, query = {}, entrance = false }: Props & { query?: Query; entrance?: boolean }) {
  const router = useRouter();
  const panel = useRef<HTMLDetailsElement>(null);
  useCatalogueEntrance(panel, entrance);
  const { rooms = "", budget = "", district = "" } = query;
  const matches = entries.filter(item => (!rooms || String(item.rooms) === rooms)
    && (!budget || Number.isFinite(Number(budget)) && item.price <= Number(budget))
    && (!district || item.districtSlug === district));
  const filtered = Boolean(rooms || budget || district);
  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const name of ["rooms", "budget", "district"]) {
      const value = String(values.get(name) ?? "");
      if (value) params.set(name, value);
    }
    router.push(params.size ? `/kvartiry?${params}` : "/kvartiry", { scroll: false });
  }
  return <>
    <details ref={panel} className="filter-panel" open={filtered || undefined}>
      <summary><span><SlidersHorizontal aria-hidden="true" />Фильтры{filtered && <span className="filter-active">Выбраны параметры</span>}</span><ChevronDown aria-hidden="true" /></summary>
      <FilterForm districts={districts} query={query} onSubmit={applyFilters} />
    </details>
    <p className="results-caption" aria-live="polite">{matches.length ? `Демо-варианты: ${matches.length} · Цены условные` : "Нет подходящих вариантов"}</p>
    {matches.length ? <div className="catalogue-list">{matches.map(item => <div key={item.id}>{item.card}</div>)}</div> : <section className="empty-state"><h2>По этим параметрам пока ничего нет</h2><p>Измените фильтры. Если нужна помощь, кнопка «Связаться» всегда в шапке.</p><Link href="/kvartiry" className="underlined-link">Сбросить фильтры</Link></section>}
  </>;
}

export function CatalogueFilters(props: Props) {
  const params = useSearchParams();
  return <CatalogueContents {...props} entrance query={{ rooms: params.get("rooms") ?? "", budget: params.get("budget") ?? "", district: params.get("district") ?? "" }} />;
}
