import type { Metadata } from "next";
import { Suspense } from "react";
import { PageCanvas } from "../components/page-canvas";
import { properties } from "../lib/properties";
import { Brief } from "./brief";
import { BriefSelection } from "./brief-selection";

export const metadata: Metadata = { title: "Личный подбор — Имя Риелтора · Уфа" };
export default function SelectionPage() {
  const choices = properties.map(({ slug, title, rooms, complex }) => ({ slug, title, rooms, complex }));
  return <PageCanvas><main className="page-shell selection-page"><Suspense fallback={<Brief selectedProperty={null} unknownProperty={false} />}><BriefSelection choices={choices} /></Suspense></main></PageCanvas>;
}
