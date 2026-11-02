"use client";

import { useSearchParams } from "next/navigation";
import { Brief } from "./brief";

type Choice = { slug: string; title: string; rooms: number; complex: string };
export function BriefSelection({ choices }: { choices: Choice[] }) {
  const slug = useSearchParams().get("property");
  const selected = choices.find(item => item.slug === slug) ?? null;
  return <Brief key={selected?.slug ?? "general"} selectedProperty={selected} unknownProperty={Boolean(slug) && !selected} />;
}
